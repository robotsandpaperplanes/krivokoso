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
  const courses = readCourses('en', storage);
  const [pilot, intervals, ...otherLegacyCourses] = courses;
  assert.deepEqual(courses.map(course => course.id), [pilotCatalog.id, 'intervals', 'notes', 'chords', 'rhythm']);
  for (const course of otherLegacyCourses) {
    assert.equal(course.total, 1);
    assert.equal(course.completed, 0);
    assert.equal(course.lessons[0].href, `/?lesson=${course.id}`);
  }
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
  const [russian, intervals, notes] = readCourses('ru', storage);
  assert.notEqual(russian.title, english.title);
  assert.equal(intervals.title, 'Интервалы');
  assert.equal(russian.completed, 1);
  assert.equal(intervals.completed, 1);
  assert.equal(notes.title, 'Ноты');
  assert.equal(notes.completed, 1);
  assert.deepEqual(
    russian.lessons.slice(0, 3).map(lesson => [lesson.id, lesson.state]),
    [[first.id, 'completed'], [second.id, 'in-progress'], [third.id, 'available']],
  );
  assert.deepEqual(russian.lessons.map(lesson => lesson.href), english.lessons.map(lesson => lesson.href));
  assert.equal(storage.getItem(PILOT_PROGRESS_KEY), savedPilot);
  assert.equal(storage.getItem(LEGACY_PROGRESS_KEY), savedLegacy);
});
