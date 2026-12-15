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
