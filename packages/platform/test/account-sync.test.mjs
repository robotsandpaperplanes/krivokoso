import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lessonVersionKey } from '@nota/core/content';
import { LessonEngine } from '@nota/core/lesson';
import { pilotLessons } from '../../../curriculum/content/pilot.js';
import { createMemoryLearnerRepository } from '../src/learner.ts';
import { applyLearningOperation, emptyEvidence, guestImportOperations, learnerProjection } from '../src/account/contract.ts';

const lesson = pilotLessons.find(item => item.id === 'pilot-04-major-triad');
const key = lessonVersionKey(lesson);
const lessons = new Map([[key, lesson]]);
const timestamp = '2026-12-23T12:00:00.000Z';

function apply(evidence, payload) {
  applyLearningOperation(evidence, { version: 1, ...payload }, lessons);
}

function guidedCursor() {
  const engine = new LessonEngine(lesson, { runId: 'original-guest' });
  while (engine.block.id !== 'guided-chord') {
    if (engine.block.completion === 'acknowledge') engine.act({ type: 'acknowledge' });
    if (engine.block.completion === 'interaction') engine.act({ type: 'interact' });
    engine.act({ type: 'next' });
  }
  return engine;
}

function submit(engine, midi) {
  engine.act({ type: 'clear' });
  for (const note of midi) engine.act({ type: 'note', midi: note });
  engine.act({ type: 'submit' });
}

test('replaying concurrent device snapshots preserves immutable shared and divergent submissions', () => {
  const guest = guidedCursor();
  submit(guest, [60, 63, 67]);
  const saved = guest.serialize();
  const first = new LessonEngine(lesson, { saved, newSubmissionId: () => '00000000-0000-4000-8000-000000000001' });
  const second = new LessonEngine(lesson, { saved, newSubmissionId: () => '00000000-0000-4000-8000-000000000002' });
  submit(first, [60, 64, 67]);
  submit(second, [60, 64, 68]);

  const evidence = emptyEvidence();
  for (const engine of [first, second, first]) apply(evidence, { kind: 'lesson', session: engine.serialize() });
  assert.equal(Object.keys(evidence.attempts).length, 3);
  assert.deepEqual(evidence.sessions[key], first.serialize());
  assert.equal(evidence.completions[key], undefined);
  const before = structuredClone(evidence);
  assert.throws(() => apply(evidence, { kind: 'lesson', session: second.serialize(), completedAt: timestamp }),
    /Invalid account learning evidence/);
  assert.deepEqual(evidence, before);
});

test('explicit import preserves the guest and established account values across interruption and replay', async () => {
  const guest = createMemoryLearnerRepository(undefined, [lesson]);
  const session = guidedCursor().serialize();
  await guest.saveLesson(session, 0);
  await guest.savePreferences({ theme: 'light', language: 'ru' });
  const original = await guest.read();

  const evidence = emptyEvidence();
  const accountSession = new LessonEngine(lesson, { runId: 'account-run' }).serialize();
  apply(evidence, { kind: 'lesson', session: accountSession });
  apply(evidence, { kind: 'preferences', patch: { language: 'es' } });
  const operations = guestImportOperations(original);
  for (const operation of [...operations, ...operations]) applyLearningOperation(evidence, operation, lessons);
  const projected = learnerProjection(evidence);
  assert.equal(projected.preferences.theme, 'light');
  assert.equal(projected.preferences.language, 'es');
  assert.deepEqual(projected.sessions[key], accountSession);
  assert.deepEqual(await guest.read(), original);
});

test('a bare or malformed completion record cannot earn course credit', () => {
  const evidence = emptyEvidence();
  const session = guidedCursor().serialize();
  apply(evidence, { kind: 'lesson', session });
  const completion = { lessonId: lesson.id, contentVersion: lesson.contentVersion, runId: session.runId, completedAt: timestamp };
  assert.throws(() => apply(evidence, { kind: 'credit', completion }), /Invalid account learning evidence/);
  assert.throws(() => apply(evidence, { kind: 'credit', completion: { ...completion, completedAt: 'bad-date' } }),
    /Invalid account learning evidence/);
  assert.equal(evidence.completions[key], undefined);
});

test('guest import retains validated first credit when the original cursor was replaced by a repeat', async () => {
  const guest = createMemoryLearnerRepository(undefined, [lesson]);
  const first = guidedCursor();
  for (const block of lesson.blocks.slice(first.progress.currentBlockIndex)) {
    const exercise = lesson.exercises[block.config.exerciseId];
    if (exercise?.type === 'note-selection') submit(first, exercise.answer);
    if (exercise?.type === 'choice') {
      first.act({ type: 'choice', value: exercise.answer });
      first.act({ type: 'submit' });
    }
    if (block.completion === 'acknowledge') first.act({ type: 'acknowledge' });
    first.act({ type: 'next' });
  }
  assert(first.progress.complete);
  await guest.saveLesson(first.serialize(), 0, timestamp);
  const repeat = new LessonEngine(lesson, { runId: 'guest-repeat' }).serialize();
  await guest.saveLesson(repeat, 1);
  const original = await guest.read();
  const evidence = emptyEvidence();
  for (const operation of guestImportOperations(original)) applyLearningOperation(evidence, operation, lessons);
  assert.deepEqual(evidence.completions[key], original.completions[key]);
  assert.deepEqual(evidence.attempts, original.attempts);
  assert.deepEqual(evidence.sessions[key], repeat);
});
