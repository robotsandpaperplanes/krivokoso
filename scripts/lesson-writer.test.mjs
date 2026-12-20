import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lessonVersionKey } from '@nota/core/content';
import { LessonEngine } from '@nota/core/lesson';
import { LearnerStorageError, LessonWriteConflict } from '@nota/platform/learner';
import { pilotLessons } from '../curriculum/content/pilot.js';
import { createLessonWriter } from '../apps/web/src/lesson-writer.ts';

const lesson = pilotLessons[0];
const key = lessonVersionKey(lesson);
const initial = new LessonEngine(lesson, { runId: 'run' }).serialize();

test('F04 queued writes expose only the latest snapshot until its own commit succeeds', async () => {
  const first = Promise.withResolvers();
  const second = Promise.withResolvers();
  const revisions = [];
  const writer = createLessonWriter({ saveLesson: (_, revision) => {
    revisions.push(revision);
    return revision === 1 ? first.promise : second.promise;
  } });
  const snapshots = [];
  const unsubscribe = writer.subscribe(() => snapshots.push(writer.snapshot().get(key)));
  const one = writer.save(initial, 1);
  const two = writer.save({ ...initial, index: 1 }, 1);
  first.resolve(2);
  assert.equal(await one, 2);
  assert.equal(writer.snapshot().get(key).status, 'pending');
  assert.equal(writer.snapshot().get(key).session.index, 1);
  second.resolve(3);
  assert.equal(await two, 3);
  unsubscribe();
  assert.deepEqual(revisions, [1, 2]);
  assert.deepEqual(snapshots.map(item => item.status), ['pending', 'pending', 'saved']);
});

test('F04 late quota failure blocks the queue and retry commits the latest Finish once', async () => {
  const first = Promise.withResolvers();
  const calls = [];
  const writer = createLessonWriter({ saveLesson: (...args) => {
    calls.push(args);
    return calls.length === 1 ? first.promise : Promise.resolve(6);
  } });
  const finish = { ...initial, index: 7 };
  const time = '2026-12-10T12:00:00.000Z';
  const one = writer.save(initial, 5);
  const two = writer.save(finish, 5, time);
  first.reject(new LearnerStorageError('Interrupted', new DOMException('Full', 'QuotaExceededError')));
  await Promise.all([assert.rejects(one, LearnerStorageError), assert.rejects(two, LearnerStorageError)]);
  const failed = writer.snapshot().get(key);
  assert.equal(failed.status, 'quota');
  assert.equal(calls.length, 1);
  const retry = writer.retry(failed);
  assert.equal(writer.snapshot().get(key).status, 'pending');
  assert.equal(await retry, 6);
  assert.equal(writer.snapshot().get(key).status, 'saved');
  assert.deepEqual(calls, [[initial, 5, undefined], [finish, 5, time]]);
  await assert.rejects(writer.retry(failed));
  assert.equal(calls.length, 2);
});

test('F04 conflicts and closed storage retain unsaved snapshots and cannot be force-retried', async () => {
  for (const [status, error] of [['conflict', new LessonWriteConflict()],
    ['unavailable', new DOMException('Closed', 'InvalidStateError')]]) {
    let calls = 0;
    const writer = createLessonWriter({ async saveLesson() { calls++; throw error; } });
    await assert.rejects(writer.save(initial, 0), error);
    const failed = writer.snapshot().get(key);
    assert.equal(failed.status, status);
    assert.deepEqual(failed.session, initial);
    await assert.rejects(writer.retry(failed));
    assert.equal(calls, 1);
  }
});
