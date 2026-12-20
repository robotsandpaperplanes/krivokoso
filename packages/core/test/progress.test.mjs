import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LessonEngine } from '../src/session.ts';
import { pilotLessons } from '../../../curriculum/content/pilot.js';

test('restore rejects an unearned comparison or a cursor past an unfinished requirement', () => {
  const lesson = pilotLessons.find(item => item.id === 'pilot-03-two-thirds');
  const engine = new LessonEngine(lesson, { runId: 'listening' });
  engine.act({ type: 'acknowledge' });
  engine.act({ type: 'next' });
  engine.act({ type: 'interact', example: 1 });
  engine.act({ type: 'interact', example: 1 });
  const partial = engine.serialize();
  assert.equal(new LessonEngine(lesson, { saved: partial }).canAdvance, false);
  assert.throws(() => new LessonEngine(lesson, {
    saved: { ...partial, completedBlockIds: [...partial.completedBlockIds, 'clips'] },
  }), /comparison/);
  assert.throws(() => new LessonEngine(lesson, {
    saved: { ...partial, index: 2, currentBlockId: lesson.blocks[2].id },
  }), /cursor skips/);
  engine.act({ type: 'interact', example: 0 });
  assert.equal(new LessonEngine(lesson, { saved: engine.serialize() }).canAdvance, true);
});

test('independent practice cannot reveal or restore a guided exercise hint', () => {
  const lesson = structuredClone(pilotLessons.find(item => item.id === 'pilot-02-pitch-distance'));
  lesson.blocks[1].type = 'independent-practice';
  const engine = new LessonEngine(lesson, { runId: 'independent' });
  engine.act({ type: 'acknowledge' });
  engine.act({ type: 'next' });
  engine.act({ type: 'hint' });
  assert.equal(engine.blockState.exercise.hintsUsed, 0);
  const saved = engine.serialize();
  saved.states[0][1].exercise.hintsUsed = 1;
  assert.throws(() => new LessonEngine(lesson, { saved }), /exercise state/);
});

for (const lesson of pilotLessons) {
  test(`${lesson.id} can restore at each step, omit optional blocks and finish`, () => {
    let engine = new LessonEngine(lesson, { runId: 'resume' });
    for (const block of lesson.blocks) {
      assert.equal(engine.block.id, block.id);
      if (!block.optional) {
        if (block.completion === 'acknowledge') {
          engine.act({ type: 'acknowledge' });
        } else if (block.type === 'comparison') {
          engine.act({ type: 'interact', example: 0 });
          assert.equal(engine.canAdvance, false);
          engine.act({ type: 'interact', example: 1 });
        } else if (block.completion === 'interaction') {
          engine.act({ type: 'interact' });
        } else {
          const exercise = lesson.exercises[block.config.exerciseId];
          if (exercise.type === 'choice') engine.act({ type: 'choice', value: exercise.answer });
          else for (const midi of exercise.answer) engine.act({ type: 'note', midi });
          engine.act({ type: 'submit' });
        }
      }
      assert.equal(engine.canAdvance, true, block.id);
      engine.act({ type: 'next' });
      engine = new LessonEngine(lesson, { saved: engine.serialize() });
    }
    assert.equal(engine.progress.complete, true);
    assert.deepEqual(new Set(engine.progress.completedBlockIds), new Set(lesson.completion.requiredBlockIds));
    const exercises = lesson.blocks.filter(block => !block.optional && block.completion === 'correct');
    assert.deepEqual(engine.progress.attempts.map(attempt => attempt.blockId), exercises.map(block => block.id));
  });
}

test('F07 Back cannot hide missing prerequisites of later interaction, submission or credit', () => {
  const lesson = pilotLessons[0];
  const engine = new LessonEngine(lesson, { runId: 'back' });
  for (const type of ['acknowledge', 'next', 'interact', 'next']) engine.act({ type });
  function checkBack() {
    const back = new LessonEngine(lesson, { saved: engine.serialize() });
    back.act({ type: 'previous' });
    back.act({ type: 'previous' });
    const saved = back.serialize();
    assert.equal(saved.index, 0);
    assert.deepEqual(new LessonEngine(lesson, { saved }).serialize(), saved);
    for (const id of ['intro', 'controls']) {
      const completedBlockIds = saved.completedBlockIds.filter(item => item !== id);
      assert.throws(() => new LessonEngine(lesson, { saved: { ...saved, completedBlockIds } }), /required block/);
    }
  }
  engine.act({ type: 'note', midi: 61 });
  checkBack();
  engine.act({ type: 'submit' });
  checkBack();
  engine.act({ type: 'note', midi: 60 });
  engine.act({ type: 'submit' });
  assert.equal(engine.canAdvance, true);
  checkBack();
});

test('F01 F07 sparse entries cannot grant comparison credit or restore missing notes', () => {
  for (const lesson of [pilotLessons[2], pilotLessons[1]]) {
    const engine = new LessonEngine(lesson, { runId: 'sparse' });
    engine.act({ type: 'acknowledge' });
    engine.act({ type: 'next' });
    const comparison = engine.block.type === 'comparison';
    if (comparison) {
      engine.act({ type: 'interact', example: 0 });
      engine.act({ type: 'interact', example: 1 });
    } else engine.act({ type: 'note', midi: 60 });
    const saved = engine.serialize();
    const interaction = saved.states[0][1];
    if (comparison) delete interaction.seen[1];
    else delete interaction.exercise.answer[0];
    assert.throws(() => new LessonEngine(lesson, { saved }), /invalid/);
  }
});
