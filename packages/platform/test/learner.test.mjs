import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lessonVersionKey } from '@nota/core/content';
import { pilotLearningPolicy } from '@nota/core/learning';
import { LessonEngine } from '@nota/core/lesson';
import { pilotLessons } from '../../../curriculum/content/pilot.js';
import { createMemoryLearnerRepository, LearnerStorageError, LessonWriteConflict } from '../src/learner.ts';

const lesson = { id: 'pilot-04-major-triad', contentVersion: '1.0.0' };
const key = lessonVersionKey(lesson);
const completedAt = '2026-12-10T12:00:00.000Z';

function session(runId = 'local-run') {
  return {
    stateVersion: 1, schemaVersion: 1, lessonId: lesson.id, contentVersion: lesson.contentVersion,
    runId, index: 4, currentBlockId: 'practice', completedBlockIds: [], states: [], attempts: [],
  };
}

function attempt(runId, number, answer, correct) {
  return {
    attemptId: JSON.stringify([runId, 'practice', number]), runId, blockId: 'practice', exerciseId: 'notes',
    attempt: number, answer, hintsUsed: 0, correct,
  };
}

test('learner preferences retain independent language, notation and instrument choices', async () => {
  const repository = createMemoryLearnerRepository();
  await repository.savePreferences({ language: 'ru', notation: 'letters', instrument: 'fretboard' });
  await repository.savePreferences({ volume: 130, sound: false });
  const { preferences } = await repository.read();
  assert.deepEqual(preferences, {
    theme: 'dark', language: 'ru', notation: 'letters', instrument: 'fretboard', volume: 100, sound: false, feedback: true,
  });
  preferences.instrument = 'piano';
  assert.equal((await repository.read()).preferences.instrument, 'fretboard');
});

test('progress counts explicit completion and preserves authored version and first submissions', async () => {
  const repository = createMemoryLearnerRepository();
  const active = session();
  const first = attempt(active.runId, 1, [60, 63, 67], false);
  const retry = attempt(active.runId, 2, [79, 72, 76], true);

  assert.equal(pilotLearningPolicy.lessonStatus(lesson, await repository.read()), 'available');
  active.attempts.push(first);
  assert.equal(await repository.saveLesson(active, 0), 1);
  assert.equal(pilotLearningPolicy.lessonStatus(lesson, await repository.read()), 'in-progress');
  active.attempts.push(retry);
  assert.equal(await repository.saveLesson(active, 1, completedAt), 2);

  const saved = await repository.read();
  assert.deepEqual(saved.sessions[key].attempts, [first, retry]);
  assert.deepEqual(saved.completions[key], { lessonId: lesson.id, contentVersion: lesson.contentVersion, runId: active.runId, completedAt });
  assert.equal(pilotLearningPolicy.lessonStatus(lesson, saved), 'completed');
  assert.equal(pilotLearningPolicy.lessonStatus({ ...lesson, contentVersion: '2.0.0' }, saved), 'available');

  await repository.saveLesson(session('another-run'), 2);
  const reopened = await repository.read();
  assert.deepEqual(reopened.sessions[key].attempts, []);
  assert.deepEqual(Object.values(reopened.attempts).map(entry => entry.answer), [first.answer, retry.answer]);
  assert.deepEqual(reopened.completions[key], saved.completions[key]);
  assert.equal(pilotLearningPolicy.lessonStatus(lesson, reopened), 'completed');
  await repository.saveLesson(session('another-run'), 3, '2026-12-11T12:00:00.000Z');
  assert.deepEqual((await repository.read()).completions[key], saved.completions[key]);
});

test('interleaved saves preserve independent sessions, first answers and history across a revision', async () => {
  const repository = createMemoryLearnerRepository();
  const pitch = pilotLessons.find(item => item.id === 'pilot-02-pitch-distance');
  const listening = pilotLessons.find(item => item.id === 'pilot-03-two-thirds');
  const pitchKey = lessonVersionKey(pitch);
  const listeningKey = lessonVersionKey(listening);
  const notes = new LessonEngine(pitch, { runId: 'pitch' });
  const clips = new LessonEngine(listening, { runId: 'listening' });
  for (const engine of [notes, clips]) {
    engine.act({ type: 'acknowledge' });
    engine.act({ type: 'next' });
  }
  notes.act({ type: 'note', midi: 60 });
  notes.act({ type: 'submit' });
  notes.act({ type: 'hint' });
  await repository.saveLesson(notes.serialize(), 0);
  clips.act({ type: 'interact', example: 1 });
  await repository.saveLesson(clips.serialize(), 0);
  await repository.savePreferences({ language: 'ru' });

  const saved = await repository.read();
  const resumed = new LessonEngine(pitch, { saved: saved.sessions[pitchKey] });
  assert.deepEqual(resumed.blockState.exercise.answer, [60]);
  assert.equal(resumed.blockState.exercise.hintsUsed, 1);
  resumed.act({ type: 'note', midi: 62 });
  resumed.act({ type: 'submit' });
  await repository.saveLesson(resumed.serialize(), 1);

  const revision = { ...pitch, contentVersion: '1.1.0' };
  assert.throws(() => new LessonEngine(revision, { saved: saved.sessions[pitchKey] }), /does not match/);
  assert.equal(pilotLearningPolicy.lessonStatus(revision, saved), 'available');
  await repository.saveLesson(new LessonEngine(revision, { runId: 'new' }).serialize(), 0);
  const current = await repository.read();
  assert.equal(current.preferences.language, 'ru');
  assert.deepEqual(current.revisions, { [pitchKey]: 2, [listeningKey]: 1, [lessonVersionKey(revision)]: 1 });
  assert.deepEqual(current.sessions[lessonVersionKey(revision)].attempts, []);
  assert.deepEqual(current.sessions[listeningKey], clips.serialize());
  assert.deepEqual(new LessonEngine(listening, { saved: current.sessions[listeningKey] }).blockState.seen, [1]);
  assert.deepEqual(current.sessions[pitchKey].attempts, resumed.progress.attempts);
  assert.deepEqual(Object.values(current.attempts).map(({ runId, contentVersion, answer, hintsUsed, correct }) =>
    [runId, contentVersion, answer, hintsUsed, correct]), [
    ['pitch', pitch.contentVersion, [60], 0, false],
    ['pitch', pitch.contentVersion, [62], 1, true],
  ]);
});

test('a stale revision or rewritten attempt leaves the previous save intact', async () => {
  const repository = createMemoryLearnerRepository();
  const active = session();
  active.attempts.push(attempt(active.runId, 1, [60, 63, 67], false));
  await repository.saveLesson(active, 0);
  const original = await repository.read();

  await assert.rejects(repository.saveLesson(active, 0, completedAt), LessonWriteConflict);
  await assert.rejects(repository.saveLesson({ ...active, attempts: [] }, 1), LearnerStorageError);
  active.attempts[0].answer[1] = 64;
  await assert.rejects(repository.saveLesson(active, 1, completedAt), LearnerStorageError);
  assert.deepEqual(await repository.read(), original);
});

function fixture() {
  const { attempts, ...cursor } = session();
  const entry = attempt(cursor.runId, 1, [60, 64, 67], true);
  const { lessonId, contentVersion, runId } = cursor;
  return {
    stateVersion: 1, preferences: {}, revisions: { [key]: 1 },
    sessions: { [key]: { ...cursor, attemptIds: [entry.attemptId] } },
    completions: { [key]: { lessonId, contentVersion, runId, completedAt } },
    attempts: { [entry.attemptId]: { ...entry, lessonId, contentVersion } },
  };
}

test('F01 invalid revisions cannot concatenate, overflow or replace committed evidence', async () => {
  for (const revision of ['1', null, -1, 0.1, NaN, Number.MAX_SAFE_INTEGER + 1, Number.MAX_SAFE_INTEGER]) {
    const raw = fixture();
    raw.revisions[key] = revision;
    const repository = createMemoryLearnerRepository(raw);
    await assert.rejects(repository.saveLesson(session('next'), revision), LearnerStorageError);
    const saved = await repository.read();
    assert.equal(saved.revisions[key], revision === Number.MAX_SAFE_INTEGER ? revision : undefined);
  }
  await assert.rejects(createMemoryLearnerRepository().saveLesson(session(), '0'), LearnerStorageError);
});

test('F01 null, misidentified and malformed completion records never grant credit', async () => {
  const credit = fixture().completions[key];
  for (const bad of [null, {}, ...[{ lessonId: 'other' }, { contentVersion: '1.1.0' }, { runId: ' ' },
    { runId: 'unrelated' }, { completedAt: '2026-02-31T12:00:00.000Z' }, { completedAt: 123 }]
    .map(patch => ({ ...credit, ...patch }))]) {
    const raw = fixture();
    raw.completions[key] = bad;
    const repository = createMemoryLearnerRepository(raw);
    assert.notEqual(pilotLearningPolicy.lessonStatus(lesson, await repository.read()), 'completed');
    await assert.rejects(repository.saveLesson(session('next'), 1, completedAt), LearnerStorageError);
  }
  assert.equal(pilotLearningPolicy.lessonStatus(lesson, { sessions: {}, completions: { [key]: null } }), 'available');
});

test('F01 isolate dangling references and invalid cursors without blocking independent writes', async () => {
  const healthy = new LessonEngine(pilotLessons[0], { runId: 'healthy' }).serialize();
  const healthyKey = lessonVersionKey(pilotLessons[0]);
  const id = Object.keys(fixture().attempts)[0];
  for (const corrupt of [
    doc => delete doc.attempts[id], doc => delete doc.revisions[key], doc => delete doc.sessions[key],
    doc => { doc.sessions[key] = null; },
    doc => { doc.sessions[key].states = new Array(1); },
    doc => { doc.attempts[id].answer = new Array(3); },
    doc => { doc.sessions[key].completedBlockIds = new Array(1); },
    ...[{ stateVersion: 2 }, { schemaVersion: 2 }, { lessonId: 'other' }, { contentVersion: '2' },
      { runId: '' }, { index: -1 }, { currentBlockId: null }, { states: [{}] }, { attemptIds: [id, id] },
      { attemptIds: [] }, { completedBlockIds: [null] }].map(patch => doc => Object.assign(doc.sessions[key], patch)),
    ...[{ attemptId: 'other' }, { lessonId: 'other' }, { contentVersion: '2' }, { runId: 'other' },
      { attempt: 2 }, { exerciseId: '' }, { correct: 1 }, { hintsUsed: -1 }, { answer: [128] }]
      .map(patch => doc => Object.assign(doc.attempts[id], patch)),
  ]) {
    const raw = fixture();
    corrupt(raw);
    const repository = createMemoryLearnerRepository(raw);
    await repository.saveLesson(healthy, 0);
    await repository.savePreferences({ notation: 'solfege' });
    const document = await repository.read();
    assert.deepEqual(document.invalidLessonKeys, [key]);
    assert.deepEqual(document.sessions, { [healthyKey]: healthy });
    assert.equal(document.preferences.notation, 'solfege');
    assert.equal(document.completions[key], undefined);
    await assert.rejects(repository.saveLesson(session('next'), 1), LearnerStorageError);
  }
});

test('F01 validate new evidence before an atomic save and refuse unsupported documents', async () => {
  const repository = createMemoryLearnerRepository(undefined, pilotLessons);
  const state = new LessonEngine(pilotLessons[0], { runId: 'fresh' }).serialize();
  await assert.rejects(repository.saveLesson(state, 0, completedAt), LearnerStorageError);
  await assert.rejects(repository.saveLesson(state, 0, ''), LearnerStorageError);
  await assert.rejects(repository.saveLesson({ ...state, currentBlockId: 'other' }, 0), LearnerStorageError);
  await assert.rejects(repository.saveLesson({ ...state, schemaVersion: 0 }, 0), LearnerStorageError);
  assert.deepEqual((await repository.read()).sessions, {});
  const unsupported = createMemoryLearnerRepository({ ...fixture(), stateVersion: 2 });
  await assert.rejects(unsupported.read(), LearnerStorageError);
  await assert.rejects(unsupported.savePreferences({ language: 'es' }), LearnerStorageError);
  await assert.rejects(unsupported.saveLesson(state, 0), LearnerStorageError);
});

test('F01 a repeat preserves first credit only with matching historical submissions', async () => {
  const pitch = pilotLessons[1];
  const engine = new LessonEngine(pitch, { runId: 'original' });
  for (const block of pitch.blocks) {
    if (block.completion === 'acknowledge') engine.act({ type: 'acknowledge' });
    else if (block.completion === 'interaction') engine.act({ type: 'interact' });
    else {
      const exercise = pitch.exercises[block.config.exerciseId];
      if (exercise.type === 'choice') engine.act({ type: 'choice', value: exercise.answer });
      else for (const midi of exercise.answer) engine.act({ type: 'note', midi });
      engine.act({ type: 'submit' });
    }
    engine.act({ type: 'next' });
  }
  const repository = createMemoryLearnerRepository(undefined, pilotLessons);
  await repository.saveLesson(engine.serialize(), 0, completedAt);
  const repeat = new LessonEngine(pitch, { runId: 'repeat' }).serialize();
  await repository.saveLesson(repeat, 1);
  const pitchKey = lessonVersionKey(pitch);
  const { sessions, attempts, completions, revisions } = await repository.read();
  assert.equal(completions[pitchKey].runId, 'original');
  assert.deepEqual(sessions[pitchKey], repeat);
  const { attempts: current, ...cursor } = repeat;
  const raw = { stateVersion: 1, attempts, completions, revisions, sessions: { [pitchKey]: { ...cursor, attemptIds: current.map(item => item.attemptId) } } };
  const entry = Object.values(attempts)[0];
  entry.answer = [];
  const forged = await createMemoryLearnerRepository(raw, pilotLessons).read();
  assert.deepEqual(forged.invalidLessonKeys, [pitchKey]);
  assert.equal(forged.completions[pitchKey], undefined);
});
