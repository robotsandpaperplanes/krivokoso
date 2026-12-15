import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { validateLesson } from '../packages/core/src/lesson-schema.js';
import { materializeCurriculumLesson } from '../packages/core/src/curriculum-exercises.js';

const usage = [
  'node scripts/validate-lesson.mjs [--seed string] [--json] FILE.json ...',
  'node scripts/validate-lesson.mjs --example ID [--seed string] [--json]',
  'Use - for stdin. --json emits one validated, playable lesson to stdout.',
].join('\n');

async function example(id) {
  const { expansionCourses } = await import('../curriculum/unpublished/expansion-content.js');
  const { default: student } = await import('../curriculum/unpublished/student.json', { with: { type: 'json' } });
  const lessons = [...student.lessons, ...expansionCourses.flatMap(course => course.lessons)];
  const selected = lessons.find(lesson => lesson.id === id);
  if (!selected) throw new Error('Unknown example. Available IDs\n' + lessons.map(lesson => lesson.id).join('\n'));
  return selected;
}

try {
  const { values, positionals } = parseArgs({
    options: { example: { type: 'string' }, seed: { type: 'string', default: '' }, json: { type: 'boolean' }, help: { type: 'boolean' } },
    allowPositionals: true,
  });
  const sources = values.example ? [values.example] : positionals;
  if (values.help) console.log(usage);
  else if (!sources.length || (values.example && positionals.length) || (values.json && sources.length !== 1)) {
    throw new Error(usage);
  } else {
    for (const source of sources) {
      try {
        const input = values.example ? await example(source) : JSON.parse(readFileSync(source === '-' ? 0 : source, 'utf8'));
        const lesson = materializeCurriculumLesson(input, values.seed);
        const errors = validateLesson(lesson);
        if (errors.length) throw new Error(errors.join('\n'));
        if (values.json) console.log(JSON.stringify(lesson, null, 2));
        else console.log(`${source} — ${lesson.id}@${lesson.contentVersion}, ${lesson.blocks.length} blocks, ${Object.keys(lesson.exercises).length} exercises`);
      } catch (error) {
        console.error(`${source}\n${error.message}`);
        process.exitCode = 1;
      }
    }
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
