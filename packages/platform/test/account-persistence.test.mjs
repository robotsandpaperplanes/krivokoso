import assert from 'node:assert/strict';
import test from 'node:test';
import { initializeAccount, getAccountState, signIn } from '../src/integrations/account-runtime.js';
import { accountBuildConfig } from '../src/integrations/account-config.mjs';
import { createExerciseState, submitAnswer } from '../../core/src/exercise-engine.js';
import { expansionCourses } from '../../../curriculum/unpublished/expansion-content.js';
import { ExpansionProgress } from '../src/integrations/expansion-progress.js';
import { applyLearnerChanges, emptyLearnerDocument } from '../src/integrations/learner-merge.js';
import { LEARNER_LEGACY_KEY, LEARNER_PREFERENCE_KEY, LearnerStorage, getLearnerPreferences, setLearnerPreferences } from '../src/integrations/learner-storage.js';

const lessonId = 'exp-intervals-basics';
const lessonKey = `expansion:${lessonId}`;

function uuid(sequence) {
  return `00000000-0000-4000-8000-${String(sequence).padStart(12, '0')}`;
}

function change(key, value, sequence, options = {}) {
  return { key, value, stamp: `${1_800_000_000_000 + sequence}:${uuid(sequence)}`, ...options };
}

function receive(document, operations) {
  return operations.reduce((current, operation) => applyLearnerChanges(current, [operation]), document);
}

function expansionState({ seed, index, attempts, attemptIds, complete = false, runId }) {
  return {
    seed,
    complete,
    state: {
      stateVersion: 1,
      lessonId,
      contentVersion: '1.0.0',
      index,
      completedBlockIds: complete ? ['question'] : [],
      states: [],
      attempts,
    },
    attemptIds,
    runId,
  };
}

function attempt(number, answer, correct) {
  return { blockId: 'question', exerciseId: 'identify', attempt: number, correct, answer, hintsUsed: 0 };
}

function browserStorage() {
  const contents = new Map();
  return {
    get length() { return contents.size; },
    key(index) { return [...contents.keys()][index] ?? null; },
    getItem(key) { return contents.get(key) ?? null; },
    setItem(key, value) { contents.set(key, value); },
    removeItem(key) { contents.delete(key); },
  };
}

test('account configuration is empty for guests and exposes only a project URL and public client key', () => {
  const url = 'https://nota-test.example.test';
  const key = 'sb_publishable_test-fixture';
  assert.deepEqual(accountBuildConfig({}), {});
  assert.deepEqual(accountBuildConfig({ NOTA_SUPABASE_URL: url, NOTA_SUPABASE_PUBLISHABLE_KEY: key }), { url, key });
  assert.deepEqual(accountBuildConfig({ NOTA_SUPABASE_URL: url, NOTA_SUPABASE_PUBLISHABLE_KEY: key, SECRET: 'ignored' }), { url, key });

  const tokenWithRole = role => `header.${Buffer.from(JSON.stringify({ role })).toString('base64url')}.signature`;
  assert.doesNotThrow(() => accountBuildConfig({
    NOTA_SUPABASE_URL: 'http://127.0.0.1:54321', NOTA_SUPABASE_PUBLISHABLE_KEY: tokenWithRole('anon'),
  }));
  for (const privileged of ['sb_secret_test-fixture', tokenWithRole('service_role')]) {
    assert.throws(() => accountBuildConfig({ NOTA_SUPABASE_URL: url, NOTA_SUPABASE_PUBLISHABLE_KEY: privileged }), /publishable key or legacy public anon key/);
  }
  assert.throws(() => accountBuildConfig({ NOTA_SUPABASE_URL: url }), /Set both/);
  assert.throws(() => accountBuildConfig({ NOTA_SUPABASE_URL: `${url}/auth`, NOTA_SUPABASE_PUBLISHABLE_KEY: key }), /project origin/);
});

test('independent preference edits survive opposite delivery orders and stale retries', () => {
  const initial = { language: 'en', instrument: 'piano', notation: 'letters' };
  const language = change('preferences', { ...initial, language: 'ru' }, 2, { previous: initial });
  const instrument = change('preferences', { ...initial, instrument: 'guitar' }, 3, { previous: initial });
  const laterLanguage = change('preferences', initial, 4, { previous: language.value });
  const cloud = applyLearnerChanges(emptyLearnerDocument(), [change('preferences', initial, 1)]);
  const chronologically = receive(cloud, [language, instrument, laterLanguage]);
  const reordered = receive(cloud, [laterLanguage, instrument, language, instrument, language]);

  assert.deepEqual(reordered, chronologically);
  assert.deepEqual(chronologically.records.preferences.value, { ...initial, instrument: 'guitar' });
  assert.deepEqual(cloud.records.preferences.value, initial);
});

test('guest import combines completion without overwriting newer cloud progress', () => {
  const legacy = change('legacy', { completed: ['notes'], activity: ['2026-11-24'], notesPlayed: 10 }, 1);
  const cloudResume = change('expansion-resume', { lessonId }, 2);
  const guest = change('legacy', { completed: ['rhythm'], activity: ['2026-11-25'], notesPlayed: 5 }, 3, { importGuest: true });
  const guestResume = change('expansion-resume', { lessonId: 'exp-another-lesson' }, 4, { importGuest: true });
  const cloud = applyLearnerChanges(emptyLearnerDocument(), [legacy, cloudResume]);
  const merged = applyLearnerChanges(cloud, [guest, guestResume, guest]);

  assert.deepEqual(merged.records.legacy.value.completed, ['notes', 'rhythm']);
  assert.deepEqual(merged.records.legacy.value.activity, ['2026-11-24', '2026-11-25']);
  assert.equal(merged.records.legacy.value.notesPlayed, 10);
  assert.deepEqual(merged.records['expansion-resume'].value, { lessonId });
  assert.deepEqual(applyLearnerChanges(merged, [guest, guestResume]), merged);
});

test('stale practice sets preserve completion and distinct attempts without replacing a newer resume state', () => {
  const wrong = attempt(1, 'perfect-fifth', false);
  const correct = attempt(2, 'major-third', true);
  const newRunAttempt = attempt(1, 'minor-third', false);
  const oldSet = expansionState({ seed: 1, index: 2, attempts: [wrong], attemptIds: [uuid(11)], runId: uuid(101) });
  const newerSet = expansionState({ seed: 2, index: 1, attempts: [newRunAttempt], attemptIds: [uuid(13)], runId: uuid(102) });
  const finishedOldSet = expansionState({ ...oldSet, seed: 1, index: 3, attempts: [wrong, correct], attemptIds: [uuid(11), uuid(12)], complete: true });
  const olderDevice = change(lessonKey, oldSet, 1);
  const newerDevice = change(lessonKey, newerSet, 2);
  const delayedFinish = change(lessonKey, finishedOldSet, 3, { previous: oldSet });
  const complete = receive(emptyLearnerDocument(), [olderDevice, newerDevice, delayedFinish]);
  const reordered = receive(emptyLearnerDocument(), [newerDevice, delayedFinish, olderDevice, delayedFinish]);
  const lesson = complete.records[lessonKey];

  assert.deepEqual(reordered, complete);
  assert.equal(lesson.value.complete, true);
  assert.equal(lesson.value.seed, 2);
  assert.equal(lesson.value.state.index, 1);
  assert.deepEqual(lesson.value.state.attempts, [newRunAttempt]);
  assert.deepEqual(Object.keys(lesson.history).sort(), [uuid(11), uuid(12), uuid(13)]);
  assert.deepEqual(lesson.history[uuid(11)].attempt, wrong);
});

test('a stale device contributes attempts without replacing an imported newer practice set', () => {
  const imported = expansionState({ seed: 2, index: 4, attempts: [], attemptIds: [], runId: uuid(101) });
  const stale = expansionState({
    seed: 1, index: 1, attempts: [attempt(1, 'perfect-fifth', false)], attemptIds: [uuid(11)], runId: uuid(102),
  });
  const cloud = receive(emptyLearnerDocument(), [
    change(lessonKey, imported, 3, { importGuest: true }),
    change(lessonKey, stale, 2),
  ]);
  assert.equal(cloud.records[lessonKey].value.seed, 2);
  assert.equal(cloud.records[lessonKey].value.state.index, 4);
  assert.deepEqual(cloud.records[lessonKey].history[uuid(11)].attempt, stale.state.attempts[0]);

  const newSet = expansionState({ seed: 3, index: 0, attempts: [], attemptIds: [], runId: uuid(103) });
  const updated = receive(cloud, [change(lessonKey, newSet, 4, { previous: imported })]);
  assert.equal(updated.records[lessonKey].value.seed, 3);
});

test('a same-set restart must start from the saved cursor to replace it', () => {
  const saved = expansionState({ seed: 0, index: 4, attempts: [], attemptIds: [], runId: uuid(101), complete: true });
  const unseen = expansionState({
    seed: 0, index: 1, attempts: [attempt(1, 'perfect-fifth', false)], attemptIds: [uuid(11)], runId: uuid(102),
  });
  const cloud = receive(emptyLearnerDocument(), [
    change(lessonKey, saved, 1),
    change(lessonKey, unseen, 2, { previous: null }),
  ]);
  assert.equal(cloud.records[lessonKey].value.state.index, 4);
  assert.equal(cloud.records[lessonKey].value.complete, true);
  assert.deepEqual(cloud.records[lessonKey].history[uuid(11)].attempt, unseen.state.attempts[0]);

  const restart = expansionState({ seed: 0, index: 0, attempts: [], attemptIds: [], runId: uuid(103) });
  const updated = receive(cloud, [change(lessonKey, restart, 3, { previous: saved })]);
  assert.equal(updated.records[lessonKey].value.state.index, 0);
  assert.equal(updated.records[lessonKey].value.complete, true);
});

test('cloud writes exclude research, authoring, credentials, and unrecognized preference fields', () => {
  const changes = [
    change('pilot', { feedback: { private: true } }, 1),
    change('authoring', { sample: true }, 2),
    change('preferences', { language: 'ru', email: 'learner@example.test', password: 'discard-this' }, 3),
  ];
  const merged = applyLearnerChanges(emptyLearnerDocument(), changes);

  assert.deepEqual(Object.keys(merged.records), ['preferences']);
  assert.deepEqual(merged.records.preferences.value, { language: 'ru' });
});

test('a provider-ordered document stays a no-op on idle polls and acknowledged retries', () => {
  const operation = change('preferences', { language: 'ru' }, 1);
  const first = applyLearnerChanges(emptyLearnerDocument(), [operation]);
  const remote = { records: first.records, version: 1 };

  assert.equal(applyLearnerChanges(remote, []), remote);
  assert.equal(applyLearnerChanges(remote, [operation]), remote);
});

test('a concurrent branch from the same practice run retains attempts without overwriting the accepted resume', () => {
  const runId = uuid(103);
  const base = expansionState({ seed: 1, index: 0, attempts: [], attemptIds: [], runId });
  const deviceA = expansionState({ seed: 1, index: 1, attempts: [attempt(1, 'perfect-fifth', false)], attemptIds: [uuid(14)], runId });
  const deviceB = expansionState({ seed: 1, index: 2, attempts: [attempt(1, 'major-third', true)], attemptIds: [uuid(15)], complete: true, runId });
  const remote = applyLearnerChanges(emptyLearnerDocument(), [change(lessonKey, base, 1)]);
  const committed = applyLearnerChanges(remote, [change(lessonKey, deviceA, 2, { previous: base })]);
  const concurrent = change(lessonKey, deviceB, 3, { previous: base });
  const retried = applyLearnerChanges(committed, [concurrent, concurrent]);

  assert.equal(retried.records[lessonKey].value.state.index, 1);
  assert.equal(retried.records[lessonKey].value.complete, true);
  assert.deepEqual(Object.keys(retried.records[lessonKey].history).sort(), [uuid(14), uuid(15)]);
});

test('guest state and per-project account journals stay isolated across reload, sign-out, and account switching', () => {
  const storage = browserStorage();
  const updates = [];
  const first = new LearnerStorage(storage, { onChange: keys => updates.push(keys) });
  first.setItem(LEARNER_LEGACY_KEY, JSON.stringify({ completed: ['notes'] }));
  first.setItem(LEARNER_PREFERENCE_KEY, JSON.stringify({ language: 'ru' }));
  first.activate('nota-test', uuid(1));
  assert.equal(first.getItem(LEARNER_LEGACY_KEY), null);
  assert.equal(first.guestImportAvailable, true);
  assert.equal(first.recordGuestImport(true), true);
  assert.equal(first.guestImportAvailable, false);
  assert.deepEqual(JSON.parse(first.getItem(LEARNER_LEGACY_KEY)).completed, ['notes']);
  assert.deepEqual(updates.at(-1), [LEARNER_LEGACY_KEY]);
  assert.equal(first.getItem(LEARNER_PREFERENCE_KEY), null);
  first.setItem(LEARNER_PREFERENCE_KEY, JSON.stringify({ instrument: 'guitar' }));
  assert.equal(first.pending.length, 2);

  const reopened = new LearnerStorage(storage);
  reopened.activate('nota-test', uuid(1));
  assert.equal(reopened.pending.length, 2);
  assert.deepEqual(JSON.parse(reopened.getItem(LEARNER_PREFERENCE_KEY)), { instrument: 'guitar' });
  reopened.activate('nota-preview', uuid(1));
  assert.equal(reopened.pending.length, 0);
  assert.equal(reopened.getItem(LEARNER_PREFERENCE_KEY), null);
  reopened.activate('nota-test', uuid(2));
  assert.equal(reopened.getItem(LEARNER_LEGACY_KEY), null);
  assert.equal(reopened.recordGuestImport(false), true);
  assert.equal(reopened.guestImportAvailable, false);
  assert.equal(reopened.pending.length, 0);
  reopened.activate(null, null);
  assert.deepEqual(JSON.parse(reopened.getItem(LEARNER_LEGACY_KEY)), { completed: ['notes'] });
  assert.deepEqual(JSON.parse(reopened.getItem(LEARNER_PREFERENCE_KEY)), { language: 'ru' });
});

test('guest import stays available after an outbox quota failure and survives once queued or acknowledged', () => {
  const backing = browserStorage();
  const setItem = backing.setItem;
  backing.setItem = (key, value) => {
    if (key.includes(':pending:')) throw new DOMException('Storage quota reached', 'QuotaExceededError');
    setItem(key, value);
  };
  backing.setItem(LEARNER_LEGACY_KEY, JSON.stringify({ completed: ['notes'] }));
  const openAccount = () => {
    const storage = new LearnerStorage(backing);
    storage.activate('nota-test', uuid(1));
    return storage;
  };

  const initial = openAccount();
  assert.equal(initial.recordGuestImport(true), false);
  assert.equal(initial.guestImportAvailable, false);
  assert.equal(initial.pending.length, 1);
  const reopened = openAccount();
  assert.equal(reopened.pending.length, 0);
  assert.equal(reopened.guestImportAvailable, true);

  const entries = initial.pending;
  const document = applyLearnerChanges(emptyLearnerDocument(), entries.flatMap(entry => entry.operations));
  assert.equal(initial.acknowledge({ revision: 1, document }, entries), true);
  assert.equal(openAccount().guestImportAvailable, false);
  assert.deepEqual(JSON.parse(openAccount().getItem(LEARNER_LEGACY_KEY)).completed, ['notes']);

  backing.setItem = setItem;
  const anotherAccount = new LearnerStorage(backing);
  anotherAccount.activate('nota-test', uuid(2));
  assert.equal(anotherAccount.recordGuestImport(true), true);
  anotherAccount.activate(null, null);
  anotherAccount.activate('nota-test', uuid(2));
  assert.equal(anotherAccount.guestImportAvailable, false);
  assert.equal(anotherAccount.pending.length, 1);
});

test('acknowledging one revision keeps a later offline edit queued and refuses an older snapshot', () => {
  const storage = new LearnerStorage(browserStorage());
  storage.activate('nota-test', uuid(1));
  storage.setItem(LEARNER_PREFERENCE_KEY, JSON.stringify({ language: 'ru' }));
  const firstBatch = storage.pending;
  storage.setItem(LEARNER_PREFERENCE_KEY, JSON.stringify({ language: 'ru', instrument: 'guitar' }));
  const document = applyLearnerChanges(emptyLearnerDocument(), firstBatch.flatMap(entry => entry.operations));

  assert.equal(storage.acknowledge({ revision: 1, document }, firstBatch), true);
  assert.equal(storage.pending.length, 1);
  assert.equal(storage.snapshot.revision, 1);
  assert.deepEqual(JSON.parse(storage.getItem(LEARNER_PREFERENCE_KEY)), { language: 'ru', instrument: 'guitar' });
  storage.acknowledge({ revision: 0, document: emptyLearnerDocument() }, []);
  assert.equal(storage.snapshot.revision, 1);
  assert.equal(storage.pending.length, 1);
});

test('a change made after observing a cloud value wins when the local clock is behind', () => {
  const storage = new LearnerStorage(browserStorage());
  storage.activate('nota-test', uuid(1));
  const ahead = String(Date.now() + 60_000).padStart(13, '0') + ':' + uuid(2);
  const document = applyLearnerChanges(emptyLearnerDocument(), [change('preferences', { language: 'ru' }, 1, { stamp: ahead })]);
  storage.acknowledge({ revision: 1, document }, []);
  storage.setItem(LEARNER_PREFERENCE_KEY, JSON.stringify({ language: 'en' }));

  assert.equal(JSON.parse(storage.getItem(LEARNER_PREFERENCE_KEY)).language, 'en');
  assert.ok(storage.pending[0].operations[0].stamp > ahead);
});

test('a guest v1 lesson resumes on another device with the original first attempt intact', () => {
  const lesson = expansionCourses[0].lessons[0];
  const key = `nota-experimental-courses-v1:${lesson.id}`;
  const guestStorage = browserStorage();
  const guest = new ExpansionProgress(guestStorage);
  const original = guest.open(lesson);
  const index = original.lesson.blocks.findIndex(block => original.lesson.exercises[block.config.exerciseId]);
  assert.ok(index >= 0);
  const block = original.lesson.blocks[index];
  const exercise = original.lesson.exercises[block.config.exerciseId];
  const answer = createExerciseState(exercise);
  original.index = index;
  original.states.set(block.id, { exercise: answer });
  const first = submitAnswer(exercise, answer);
  assert.equal(first.correct, false);
  original.recordAttempt(block.id, first);
  const { seed, complete, state } = JSON.parse(guestStorage.getItem(key));
  guestStorage.setItem(key, JSON.stringify({ seed, complete, state }));

  const importing = new LearnerStorage(guestStorage);
  importing.activate('nota-test', uuid(1));
  importing.recordGuestImport(true);
  const cloud = applyLearnerChanges(emptyLearnerDocument(), importing.pending.flatMap(item => item.operations));
  const secondDevice = new LearnerStorage(browserStorage());
  secondDevice.activate('nota-test', uuid(1));
  secondDevice.acknowledge({ revision: 1, document: cloud }, []);
  const remote = new ExpansionProgress(secondDevice, undefined, secondDevice.setItem.bind(secondDevice));
  const restored = remote.open(lesson);
  assert.deepEqual(restored.exportState(), original.exportState());
  assert.equal(secondDevice.pending.length, 0);

  const retryState = restored.states.get(block.id).exercise;
  retryState.answer = structuredClone(exercise.answer);
  const retry = submitAnswer(exercise, retryState);
  assert.equal(retry.correct, true);
  restored.recordAttempt(block.id, retry);
  const operations = secondDevice.pending.flatMap(item => item.operations);
  const updated = applyLearnerChanges(cloud, [...operations, ...operations]);
  const record = updated.records[`expansion:${lesson.id}`];
  assert.equal(record.value.state.attempts.length, 2);
  assert.equal(Object.keys(record.history).length, 2);
  assert.deepEqual(record.value.state.attempts[0], { ...first, blockId: block.id });
});

test('account integration is dormant without explicit configuration', async () => {
  await initializeAccount({});
  assert.equal(getAccountState().configured, false);
  await assert.rejects(signIn(), { code: 'not_configured' });
});

test('preference conversion reads only the supplied storage adapter and keeps account data isolated', () => {
  const guest = new LearnerStorage(browserStorage());
  guest.setItem(LEARNER_LEGACY_KEY, JSON.stringify({ instrument: 'guitar' }));
  assert.equal(setLearnerPreferences(guest, { language: 'es', notation: 'solfege' }), true);
  assert.equal(getLearnerPreferences(guest).instrument, 'guitar');
  guest.activate('test-project', uuid(1));
  assert.equal(getLearnerPreferences(guest).language, 'en');
  assert.equal(getLearnerPreferences(guest).instrument, 'piano');
  assert.equal(setLearnerPreferences(guest, { language: 'ru' }), true);
  assert.equal(getLearnerPreferences(guest).language, 'ru');
  guest.activate(null, null);
  assert.equal(getLearnerPreferences(guest).language, 'es');
  assert.equal(getLearnerPreferences(guest).notation, 'solfege');
});
