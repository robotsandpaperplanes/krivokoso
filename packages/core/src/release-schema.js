import { validateLesson } from './lesson-schema.js';

const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const text = value => typeof value === 'string' && value.trim().length > 0;
const texts = value => Array.isArray(value) && value.length > 0 && value.every(text);
const slug = value => text(value) && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
const revision = value => text(value) && /^\d+\.\d+\.\d+$/.test(value);

// Both the node publication check and the browser loader use this pure reader.
export function validateRelease(manifest, course, locales, availableAssets, files = { source: 'pilot.json', overlays: 'locales.json' }) {
  const errors = [];
  function check(valid, path, reason) {
    if (!valid) errors.push(`curriculum/content/${path}: ${reason}`);
  }
  const release = (valid, path, reason) => check(valid, 'release.json:' + path, reason);
  const catalog = (valid, path, reason) => check(valid, files.source + ':' + path, reason);
  const overlay = (valid, path, reason) => check(valid, files.overlays + ':' + path, reason);
  release(record(manifest), '$', 'expected a release manifest');
  catalog(record(course), '$', 'expected a course');
  overlay(record(locales), '$', 'expected locale metadata');
  if (errors.length) return errors;

  release(manifest.schemaVersion === 1, 'schemaVersion', 'supported version is 1');
  release(manifest.readerVersion === 1, 'readerVersion', 'requires content reader 1');
  release(revision(manifest.releaseVersion), 'releaseVersion', 'expected major.minor.patch');
  release(manifest.classification === 'approved', 'classification', 'only approved content may be published');
  release(manifest.status === 'published', 'status', 'expected an explicitly published release');
  release(texts(manifest.sources), 'sources', 'approval sources required');
  release(manifest.locale === 'en', 'locale', 'the source locale is en');
  release(manifest.source === files.source, 'source', 'expected ' + files.source);
  release(manifest.overlays === files.overlays, 'overlays', 'expected ' + files.overlays);
  release(text(manifest.illustration) && availableAssets?.includes(manifest.illustration), 'illustration', 'unknown asset');
  release(manifest.courseId === course.id, 'courseId', 'must reference the supplied course');
  release(manifest.catalogVersion === course.catalogVersion, 'catalogVersion', 'course version mismatch');
  catalog(course.catalogVersion === 1, 'catalogVersion', 'supported version is 1');
  catalog(slug(course.id), 'id', 'expected a stable route identifier');
  for (const key of ['title', 'description']) catalog(text(course[key]), key, 'required text');
  catalog(texts(course.objectives), 'objectives', 'at least one learning objective required');
  catalog(Array.isArray(course.lessons) && course.lessons.length, 'lessons', 'expected a nonempty ordered list');
  release(Array.isArray(manifest.lessons) && manifest.lessons.length === course.lessons?.length,
    'lessons', 'list each course lesson exactly once, in course order');
  if (!Array.isArray(course.lessons) || !Array.isArray(manifest.lessons)) return errors;

  const ids = course.lessons.map(lesson => lesson?.id);
  const published = new Set();
  for (const [i, ref] of manifest.lessons.entries()) {
    const path = `lessons[${i}]`;
    const lesson = course.lessons[i];
    release(slug(ref?.id) && ref.id === ids[i] && !published.has(ref.id), path + '.id', 'duplicate, missing or out of course order');
    published.add(ref?.id);
    release(revision(ref?.contentVersion) && ref.contentVersion === lesson?.contentVersion,
      path + '.contentVersion', 'must pin the exact course lesson revision');
    release(ref?.alternateInstrument === undefined || typeof ref.alternateInstrument === 'boolean',
      path + '.alternateInstrument', 'expected boolean');
  }

  for (const [i, lesson] of course.lessons.entries()) {
    const path = `lessons[${i}]`;
    catalog(slug(lesson?.id) && ids.indexOf(lesson.id) === i, path + '.id', 'unique route identifier required');
    catalog(revision(lesson?.contentVersion), path + '.contentVersion', 'expected major.minor.patch');
    catalog(lesson?.provenance?.status === 'approved', path + '.provenance.status', 'approved lesson required');
    const issues = validateLesson(lesson, { knownLessonIds: ids });
    for (const issue of issues) errors.push(`curriculum/content/${files.source}:${path}.${issue}`);
    if (issues.length) continue;
    for (const exercise of Object.values(lesson.exercises)) {
      const field = path + '.exercises.' + exercise.id;
      catalog(exercise.retry.maxAttempts === null, field + '.retry.maxAttempts', 'the open Pilot requires unlimited retries');
      if (manifest.lessons[i]?.alternateInstrument && exercise.type === 'note-selection') {
        catalog(exercise.interaction.mode === 'pitch-class-set', field + '.interaction.mode',
          'alternate instruments cannot replace exact MIDI controls');
      }
    }
  }

  const scheduled = [];
  let previousDay = 0;
  catalog(Array.isArray(course.advisorySchedule), 'advisorySchedule', 'expected ordered days');
  if (Array.isArray(course.advisorySchedule)) course.advisorySchedule.forEach((day, i) => {
    const path = `advisorySchedule[${i}]`;
    catalog(Number.isInteger(day?.day) && day.day > previousDay, path + '.day', 'days must be positive and increasing');
    previousDay = day?.day;
    catalog(texts(day?.lessonIds), path + '.lessonIds', 'expected course lessons');
    if (texts(day?.lessonIds)) day.lessonIds.forEach((id, j) => {
      catalog(id === ids[scheduled.length], path + '.lessonIds[' + j + ']', 'missing, repeated or out of course order');
      scheduled.push(id);
    });
  });
  catalog(scheduled.length === ids.length, 'advisorySchedule', 'include each lesson once');

  overlay(locales.courseId === course.id, 'courseId', 'wrong course');
  overlay(locales.releaseVersion === manifest.releaseVersion, 'releaseVersion', 'stale translation metadata');
  overlay(text(locales.source), 'source', 'source required');
  const fields = (data, path, keys) => {
    overlay(record(data), path, 'expected object');
    if (record(data)) for (const key of Object.keys(data)) overlay(keys.includes(key), path + '.' + key, 'unsupported overlay field');
  };
  fields(locales, '$', ['courseId', 'releaseVersion', 'source', 'introduction', 'ru']);
  fields(locales.introduction, 'introduction', ['en', 'ru', 'es']);
  for (const locale of ['en', 'ru', 'es']) overlay(text(locales.introduction?.[locale]), 'introduction.' + locale, 'expected introduction');
  fields(locales.ru, 'ru', ['title', 'description', 'lessons']);
  for (const key of ['title', 'description']) overlay(text(locales.ru?.[key]), 'ru.' + key, 'expected course text');
  fields(locales.ru?.lessons, 'ru.lessons', ids);
  if (record(locales.ru?.lessons)) for (const [id, title] of Object.entries(locales.ru.lessons)) {
    overlay(text(title), 'ru.lessons.' + id, 'expected lesson title');
  }

  if (errors.length) return errors;
  const visited = new Set();
  const active = new Set();
  function visit(i) {
    if (visited.has(i)) return;
    active.add(i);
    course.lessons[i].prerequisites.forEach((id, j) => {
      const target = ids.indexOf(id);
      if (active.has(target)) catalog(false, `lessons[${i}].prerequisites[${j}]`, 'cycle through ' + id);
      else visit(target);
    });
    active.delete(i);
    visited.add(i);
  }
  course.lessons.forEach((_, i) => visit(i));
  return errors;
}
