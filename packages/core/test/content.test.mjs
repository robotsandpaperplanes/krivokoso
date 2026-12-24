import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { loadRelease, validateRelease } from '../src/content.ts';
import { pilotCatalog } from '../../../curriculum/content/pilot.js';
import release from '../../../curriculum/content/release.json' with { type: 'json' };
import locales from '../../../curriculum/content/locales.json' with { type: 'json' };

const inputs = [release, pilotCatalog, locales, ['curriculum/content/assets/course-triads.webp']];

test('the first release matches the complete approved catalog from 60364e7', () => {
  const { course, manifest } = loadRelease(...inputs);
  assert.deepEqual(course, pilotCatalog);
  assert.equal(course.lessons.length, 10);
  assert.equal(createHash('sha256').update(JSON.stringify(course)).digest('hex'),
    '2f605c8e7b3bebabdb5ba393fcb28014d0dc12222415c8bc6238e7baee1b0777');
  assert.deepEqual(manifest.lessons.map(ref => ref.id), course.lessons.map(lesson => lesson.id));
  course.lessons[0].title = 'mutated';
  assert.notEqual(course.lessons[0].title, pilotCatalog.lessons[0].title);
});

function invalid(path, mutate) {
  const input = structuredClone(inputs);
  mutate(...input);
  const errors = validateRelease(...input);
  assert(errors.some(error => error.startsWith('curriculum/content/' + path + ':')), errors.join('\n'));
  assert.throws(() => loadRelease(...input), error => error.message === errors.join('\n'));
}

test('publication is explicit and requires an approved course and lesson provenance', () => {
  for (const classification of ['experimental', 'reference', 'test-fixture', 'draft', undefined]) {
    invalid('release.json:classification', m => { m.classification = classification; });
  }
  invalid('release.json:status', m => { m.status = 'unpublished'; });
  invalid('pilot.json:lessons[1].provenance.status', (_, c) => { c.lessons[1].provenance.status = 'prototype'; });
  invalid('release.json:sources', m => { m.sources = []; });
});

test('rejects broken references, duplicate membership, reordered and cyclic lessons', () => {
  invalid('release.json:courseId', m => { m.courseId = 'wrong'; });
  invalid('release.json:source', m => { m.source = 'wrong.json'; });
  invalid('release.json:lessons[1].id', m => { m.lessons[1] = m.lessons[0]; });
  invalid('pilot.json:lessons[1].id', (_, c) => { c.lessons[1].id = c.lessons[0].id; });
  invalid('pilot.json:advisorySchedule[0].lessonIds[0]', (_, c) => { c.advisorySchedule[0].lessonIds.reverse(); });
  invalid('pilot.json:lessons[0].prerequisites[0]', (_, c) => { c.lessons[0].prerequisites.push('missing'); });
  invalid('pilot.json:lessons[1].prerequisites[0]', (_, { lessons }) => {
    lessons[0].prerequisites.push(lessons[1].id);
    lessons[1].prerequisites.push(lessons[0].id);
  });
  invalid('pilot.json:lessons[0].blocks[1].config.exerciseId', (_, c) => { c.lessons[0].blocks[1].config.exerciseId = 'missing'; });
});

test('rejects incompatible revisions, control substitutions and unsupported reader versions', () => {
  for (const key of ['readerVersion', 'schemaVersion', 'catalogVersion']) invalid('release.json:' + key, m => { m[key] = 2; });
  invalid('release.json:lessons[0].contentVersion', m => { m.lessons[0].contentVersion = '1.0.1'; });
  invalid('pilot.json:lessons[0].schemaVersion', (_, c) => { c.lessons[0].schemaVersion = 2; });
  invalid('pilot.json:lessons[0].exercises.interval.interaction.mode', m => { m.lessons[0].alternateInstrument = true; });
  invalid('pilot.json:lessons[0].exercises.pitch.retry.maxAttempts', (_, c) => { c.lessons[0].exercises.pitch.retry.maxAttempts = 1; });
});

test('assets and translations must resolve to compatible presentation fields', () => {
  invalid('release.json:illustration', m => { m.illustration = '../missing.webp'; });
  invalid('locales.json:releaseVersion', (_, __, l) => { l.releaseVersion = '1.0.1'; });
  invalid('locales.json:ru.lessons.missing', (_, __, l) => { l.ru.lessons.missing = 'extra'; });
  invalid('locales.json:ru.answer', (_, __, l) => { l.ru.answer = [60]; });
  invalid('locales.json:introduction.fr', (_, __, l) => { l.introduction.fr = 'unsupported'; });
});

test('loads two independent courses and rejects collisions or unpublished material', async () => {
  const { loadPublications, lessonVersionKey } = await import('../src/content.ts');
  const { pilotLearningPolicy } = await import('../src/learning.ts');
  const [manifest, course, metadata, availableAssets] = structuredClone(inputs);
  const first = { manifest, course, locales: metadata, availableAssets };
  const independent = structuredClone(course.lessons[0]);
  independent.id = 'publication-fixture-lesson';
  const files = { source: 'other-course.json', overlays: 'other-locales.json' };
  const second = {
    availableAssets, files,
    course: { ...course, id: 'publication-fixture-course', lessons: [independent], advisorySchedule: [{ day: 1, lessonIds: [independent.id] }] },
    manifest: { ...manifest, ...files, courseId: 'publication-fixture-course', lessons: [{ id: independent.id, contentVersion: independent.contentVersion }] },
    locales: { ...metadata, courseId: 'publication-fixture-course', ru: { ...metadata.ru, lessons: {} } },
  };
  const [original, other] = loadPublications([first, second]);
  assert.equal(original.course.lessons.length, 10);
  assert.deepEqual(other.course.lessons.map(lesson => lesson.id), [independent.id]);
  const originalLesson = original.course.lessons[0];
  const evidence = { sessions: {}, completions: { [lessonVersionKey(originalLesson)]: {
    lessonId: originalLesson.id, contentVersion: originalLesson.contentVersion, runId: 'proof', completedAt: '2026-01-01T00:00:00.000Z',
  } } };
  assert.equal(pilotLearningPolicy.lessonStatus(originalLesson, evidence), 'completed');
  assert.equal(pilotLearningPolicy.lessonStatus(independent, evidence), 'available');
  assert.throws(() => loadPublications([first, first]), /Duplicate published course ID/);
  const duplicate = structuredClone(second);
  duplicate.course.lessons[0].id = duplicate.manifest.lessons[0].id = duplicate.course.advisorySchedule[0].lessonIds[0] = originalLesson.id;
  assert.throws(() => loadPublications([first, duplicate]), /Duplicate published lesson ID/);
  second.manifest.status = 'unpublished';
  assert.throws(() => loadPublications([first, second]), /explicitly published/);
});
