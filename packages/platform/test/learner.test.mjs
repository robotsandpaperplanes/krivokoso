import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lessonVersionKey } from '@nota/core/content';
import { pilotLearningPolicy } from '@nota/core/learning';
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
