import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { LessonEngine } from '../../packages/core/src/session.ts';
import { expansionCourses } from '../unpublished/expansion-content.js';
import { lessonTemplates } from '../unpublished/lesson-content.js';

function validate(args, input) {
  return spawnSync(process.execPath, ['--experimental-strip-types', 'scripts/validate-lesson.mjs', ...args], {
    cwd: new URL('../../', import.meta.url), input, encoding: 'utf8',
  });
}

test('the authoring CLI reads a file or stdin, emits playable JSON and reports schema paths', () => {
  const original = lessonTemplates.find(item => item.id === 'template-guided');
  const result = validate(['--json', 'docs/lesson-examples/template-guided.json']);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), original);
  const draft = structuredClone(original);
  draft.blocks[1].config.exerciseId = 'missing';
  const invalid = validate(['--json', '-'], JSON.stringify(draft));
  assert.equal(invalid.status, 1);
  assert.equal(invalid.stdout, '');
  assert.match(invalid.stderr, /blocks\[1\].*exerciseId/);
  assert.equal(validate(['-'], '{').status, 1);
});

test('experimental practice exports a reproducible concrete lesson for the Storybook preview', () => {
  const source = expansionCourses.flatMap(course => course.lessons)
    .find(lesson => lesson.blocks.some(block => block.type === 'generated-practice'));
  const args = ['--example', source.id, '--seed', 'rehearsal', '--json'];
  const first = validate(args);
  assert.equal(first.status, 0, first.stderr);
  assert.equal(first.stdout, validate(args).stdout);
  const engine = new LessonEngine(JSON.parse(first.stdout), { runId: 'preview' });
  assert.equal(engine.lesson.id, source.id);
  assert.ok(engine.lesson.blocks.every(block => block.type !== 'generated-practice'));
  assert.ok(Object.keys(engine.lesson.exercises).length > 0);
});
