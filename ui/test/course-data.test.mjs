import assert from 'node:assert/strict';
import test from 'node:test';
import { readCourses } from '../src/course-data.js';
import { LessonSession } from '../src/lesson-session.js';
import { LEGACY_PROGRESS_KEY, lessons } from '../src/music.js';
import { pilotCatalog } from '../src/pilot-content.js';
import { PILOT_PROGRESS_KEY, PilotProgress } from '../src/pilot-progress.js';

function memoryStorage() {
  const values = new Map();
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
}

test('the catalog uses the existing courses and has no fictitious progress', () => {
  const storage = memoryStorage();
  const [pilot, intervals] = readCourses('en', storage);
  assert.equal(pilot.title, pilotCatalog.title);
  assert.equal(pilot.description, pilotCatalog.description);
  assert.deepEqual(pilot.lessons.map(lesson => lesson.title), pilotCatalog.lessons.map(lesson => lesson.title));
  assert.equal(pilot.lessons[0].href, `/pilot?lesson=${pilotCatalog.lessons[0].id}`);
  assert.equal(pilot.total, pilotCatalog.lessons.length);
  assert.equal(pilot.completed, 0);
  assert.ok(pilot.lessons.every(lesson => lesson.state === 'available'));
  assert.equal(intervals.description, lessons.find(lesson => lesson.id === 'intervals').subtitle);
  assert.equal(intervals.lessons[0].href, '/?lesson=intervals');
  assert.equal(intervals.completed, 0);
  assert.equal(storage.getItem(PILOT_PROGRESS_KEY), null);
  assert.equal(storage.getItem(LEGACY_PROGRESS_KEY), null);
});

test('both existing progress stores survive catalog reads and language changes', () => {
  const storage = memoryStorage();
  const store = new PilotProgress(pilotCatalog, storage);
  const [first, second, third] = pilotCatalog.lessons;
  const session = new LessonSession(first);
  for (const block of first.blocks) if (!block.optional) session.completeBlock(block.id);
  store.saveLesson(first.id, session.exportState(), session.snapshot());
  store.startSession(second.id);
  storage.setItem(LEGACY_PROGRESS_KEY, JSON.stringify({ completed: ['notes', 'intervals'] }));

  const savedPilot = storage.getItem(PILOT_PROGRESS_KEY);
  const savedLegacy = storage.getItem(LEGACY_PROGRESS_KEY);
  const [english] = readCourses('en', storage);
  const [russian, intervals] = readCourses('ru', storage);
  assert.notEqual(russian.title, english.title);
  assert.equal(intervals.title, 'Интервалы');
  assert.equal(russian.completed, 1);
  assert.equal(intervals.completed, 1);
  assert.deepEqual(
    russian.lessons.slice(0, 3).map(lesson => [lesson.id, lesson.state]),
    [[first.id, 'completed'], [second.id, 'in-progress'], [third.id, 'available']],
  );
  assert.deepEqual(russian.lessons.map(lesson => lesson.href), english.lessons.map(lesson => lesson.href));
  assert.equal(storage.getItem(PILOT_PROGRESS_KEY), savedPilot);
  assert.equal(storage.getItem(LEGACY_PROGRESS_KEY), savedLegacy);
});

test('four localized mock courses are presentation-only and never write learner data', () => {
  const reads = [];
  const storage = {
    getItem(key) { reads.push(key); return null; },
    setItem() { assert.fail('Reading the catalog must not write learner data'); },
  };
  const english = readCourses('en', storage);
  const russian = readCourses('ru', storage);
  assert.equal(english.length, 6);
  assert.equal(russian.length, 6);
  assert.equal(new Set(english.map(course => course.id)).size, 6);
  const mocks = english.slice(2);
  assert.ok(mocks.some(course => course.completed === 0), 'Include a not-started fixture');
  assert.ok(mocks.some(course => course.completed > 0 && course.completed < course.total), 'Include an in-progress fixture');
  assert.ok(mocks.some(course => course.completed === course.total), 'Include a completed fixture');
  assert.equal(new Set(mocks.map(course => JSON.stringify(course.illustration))).size, 4);
  for (const [index, course] of mocks.entries()) {
    const translated = russian[index + 2];
    assert.equal(course.id, translated.id);
    assert.notEqual(course.title, translated.title);
    assert.notEqual(course.description, translated.description);
    assert.ok(course.description.length > 0);
    assert.equal(course.total, course.lessons.length);
    assert.ok(course.total > 0);
    assert.equal(course.completed, course.lessons.filter(lesson => (lesson.state ?? lesson.status) === 'completed').length);
    assert.deepEqual([course.completed, course.total], [translated.completed, translated.total]);
    assert.ok(course.lessons.every(lesson => !lesson.href), 'Placeholder lessons must not launch real learning or assessment');
    for (const lesson of course.lessons) {
      assert.ok(!pilotCatalog.lessons.some(real => real.id === lesson.id));
      assert.ok(!lessons.some(real => real.id === lesson.id));
    }
  }
  assert.ok(reads.every(key => key === PILOT_PROGRESS_KEY || key === LEGACY_PROGRESS_KEY));
});
