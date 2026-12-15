import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { build } from 'vite';
import { validateRelease } from '../packages/core/src/release-schema.js';
import release from '../curriculum/content/release.json' with { type: 'json' };
import catalog from '../curriculum/content/pilot.json' with { type: 'json' };
import translations from '../curriculum/content/locales.json' with { type: 'json' };
import fixture from './fixtures/pilot-addition.json' with { type: 'json' };

// Build an isolated edition with exactly the same application and only its JSON inputs changed.
function edition(ids) {
  const has = lesson => ids.includes(lesson.id);
  const manifest = { ...release, lessons: release.lessons.filter(has) };
  const course = {
    ...catalog, lessons: catalog.lessons.filter(has),
    advisorySchedule: catalog.advisorySchedule.map(day => ({
      ...day, lessonIds: day.lessonIds.filter(id => ids.includes(id)),
    })).filter(day => day.lessonIds.length),
  };
  const locales = structuredClone(translations);
  for (const id of Object.keys(locales.ru.lessons)) if (!ids.includes(id)) delete locales.ru.lessons[id];
  const errors = validateRelease(manifest, course, locales, ['curriculum/content/assets/course-triads.webp']);
  if (errors.length || ids.length !== course.lessons.length) throw new Error(errors.join('\n') || 'Unexpected test membership');
  return { release: manifest, pilot: course, locales };
}

export async function buildTestCatalog(directory) {
  edition(fixture.initial);
  const expanded = edition([...fixture.initial, ...fixture.add]);
  const alias = {};
  for (const [name, data] of Object.entries(expanded)) {
    const file = resolve(directory, name + '.json');
    await writeFile(file, JSON.stringify(data));
    alias['../../../curriculum/content/' + name + '.json'] = file;
  }
  const outDir = resolve(directory, 'dist');
  await build({
    root: resolve(import.meta.dirname, '../apps/web'), logLevel: 'error',
    resolve: { alias }, build: { outDir },
  });
  return outDir;
}
