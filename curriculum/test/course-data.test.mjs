import assert from 'node:assert/strict';
import test from 'node:test';
import { pilotLearningPolicy } from '../../packages/core/src/learning.ts';
import { LessonSession } from '../../packages/core/src/lesson-session.js';
import { LEARNER_LEGACY_KEY, LearnerStorage, setLearnerPreferences } from '../../packages/platform/src/integrations/learner-storage.js';
import { PILOT_PROGRESS_KEY, recoverPilot } from '../../packages/platform/src/integrations/research.js';
import { PilotProgress } from '../../packages/platform/test/pilot-course-fixture.js';
import { pilotCatalog, pilotRussian } from '../content/pilot.js';
import { prototypeCourses } from '../unpublished/course-data.js';
import { lessons, completionCopy, rhythmTask } from '../unpublished/prototype.js';
import { expansionCourses } from '../unpublished/expansion-content.js';
import student from '../unpublished/student.json' with { type: 'json' };

function memoryStorage() {
  const values = new Map();
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
}

test('the published catalog has no fictitious progress or unpublished memberships', () => {
  const empty = { sessions: {}, completions: {} };
  const ids = new Set(pilotCatalog.lessons.map(lesson => lesson.id));
  assert.equal(ids.size, 10);
  assert.ok(pilotCatalog.lessons.every(lesson => pilotLearningPolicy.lessonStatus(lesson, empty) === 'available'));
  assert.equal(expansionCourses.length, 7);
  const experimental = expansionCourses.flatMap(course => course.lessons);
  assert.equal(experimental.length, 35);
  for (const lesson of [...experimental, ...student.lessons, ...lessons]) assert.ok(!ids.has(lesson.id));
  assert.deepEqual(prototypeCourses.map(course => course.id), ['intervals', 'notes', 'chords', 'rhythm']);
  for (const course of prototypeCourses) {
    const matching = lessons.filter(lesson => lesson.id === course.id);
    assert.equal(matching.length, 1);
    assert.ok(completionCopy[course.id]);
    assert.ok(matching[0].subtitle);
    for (const language of ['en', 'ru', 'es']) {
      assert.ok(course.title[language]);
      assert.ok(course.introduction[language]);
    }
  }
  assert.match(rhythmTask.body, /four count-in clicks/);
  assert.match(rhythmTask.body, /eight beats/);
});

test('both original progress stores survive research recovery and language changes without new course credit', () => {
  const storage = memoryStorage();
  const learner = new LearnerStorage(storage);
  assert.equal(recoverPilot(storage), null);
  assert.equal(learner.getItem(LEARNER_LEGACY_KEY), null);
  const store = new PilotProgress(pilotCatalog, storage);
  const [first, second, third] = pilotCatalog.lessons;
  const session = new LessonSession(first);
  for (const block of first.blocks) if (!block.optional) session.completeBlock(block.id);
  store.saveLesson(first.id, session.exportState(), session.snapshot());
  store.startSession(second.id);
  storage.setItem(LEARNER_LEGACY_KEY, JSON.stringify({ completed: ['notes', 'intervals'] }));
  const savedPilot = storage.getItem(PILOT_PROGRESS_KEY);
  const savedLegacy = storage.getItem(LEARNER_LEGACY_KEY);

  assert.notEqual(pilotRussian.title, pilotCatalog.title);
  assert.equal(prototypeCourses.find(course => course.id === 'intervals').title.ru, 'Интервалы');
  assert.equal(prototypeCourses.find(course => course.id === 'notes').title.ru, 'Ноты');
  for (const language of ['en', 'ru', 'es']) {
    assert.ok(setLearnerPreferences(learner, { language }));
    const recovered = JSON.parse(recoverPilot(storage).text);
    assert.ok(recovered.lessons[first.id].completedAt);
    assert.equal(recovered.lastLessonId, second.id);
    assert.equal(recovered.lessons[third.id], undefined);
    assert.equal(pilotLearningPolicy.lessonStatus(first, { sessions: {}, completions: {} }), 'available');
    assert.equal(storage.getItem(PILOT_PROGRESS_KEY), savedPilot);
    assert.equal(storage.getItem(LEARNER_LEGACY_KEY), savedLegacy);
  }
});
