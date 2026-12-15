import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { loadLesson } from '../src/content.ts';
import { LessonEngine } from '../src/session.ts';
import { pilotLessons } from '../../../curriculum/content/pilot.js';

const loadPilot = id => loadLesson(pilotLessons.find(lesson => lesson.id === id));
const act = (engine, type) => engine.act({ type });
const play = (engine, notes) => notes.forEach(midi => engine.act({ type: 'note', midi }));
const choose = (engine, value) => engine.act({ type: 'choice', value });

function advance(engine, completion = engine.block.completion) {
  const previous = engine.block.id;
  if (completion === 'acknowledge') act(engine, 'acknowledge');
  if (completion === 'interaction') act(engine, 'interact');
  act(engine, 'next');
  assert.notEqual(engine.block.id, previous);
}

test('approved C major saves separate attempts and restores the active block, hints and selected notes', () => {
  const definition = loadPilot('pilot-04-major-triad');
  let engine = new LessonEngine(definition, { runId: 'major-triad-run' });
  for (let index = 0; index < 5; index++) advance(engine);
  assert.equal(engine.block.id, 'guided-chord');
  act(engine, 'next');
  assert.equal(engine.block.id, 'guided-chord');
  play(engine, [60, 63, 67]);
  act(engine, 'submit');
  act(engine, 'hint');
  const incorrect = engine.serialize().attempts[0];
  assert.deepEqual(incorrect, {
    attemptId: '["major-triad-run","guided-chord",1]', runId: 'major-triad-run', blockId: 'guided-chord',
    exerciseId: 'guided-chord', attempt: 1, correct: false, answer: [60, 63, 67], hintsUsed: 0,
  });
  act(engine, 'clear');
  play(engine, [79, 72]);
  const saved = JSON.parse(JSON.stringify(engine.serialize()));
  engine = new LessonEngine(definition, { saved });
  assert.equal(engine.block.id, 'guided-chord');
  assert.equal(engine.runId, 'major-triad-run');
  assert.deepEqual(engine.blockState.exercise.answer, [79, 72]);
  assert.equal(engine.blockState.exercise.hintsUsed, 1);
  play(engine, [76]);
  act(engine, 'submit');
  const [first, retry] = engine.serialize().attempts;
  assert.deepEqual(first, incorrect);
  assert.equal(retry.attemptId, '["major-triad-run","guided-chord",2]');
  assert.equal(retry.hintsUsed, 1);
  assert.deepEqual(retry.answer, [79, 72, 76]);
  assert.equal(retry.correct, true);

  advance(engine);
  play(engine, [60, 64, 67]);
  act(engine, 'submit');
  advance(engine);
  choose(engine, 'third');
  act(engine, 'submit');
  advance(engine);
  advance(engine);
  assert.equal(engine.progress.complete, false);
  act(engine, 'acknowledge');
  assert.equal(engine.progress.complete, true);
  assert.equal(new LessonEngine(definition, { saved: engine.serialize() }).progress.complete, true);
});

test('another Pilot lesson restores comparison state and grades pitches as an exact ordered MIDI sequence', () => {
  const definition = loadPilot('pilot-03-two-thirds');
  let engine = new LessonEngine(definition, { runId: 'two-thirds-run' });
  advance(engine);
  assert.equal(engine.block.id, 'clips');
  engine.act({ type: 'interact', example: 1 });
  engine = new LessonEngine(definition, { saved: engine.serialize() });
  assert.deepEqual(engine.blockState.seen, [1]);
  assert.equal(engine.canAdvance, false);
  engine.act({ type: 'interact', example: 0 });
  advance(engine);
  choose(engine, 'b');
  act(engine, 'submit');
  advance(engine);
  advance(engine);
  engine.act({ type: 'interact', value: 3 });
  assert.equal(engine.blockState.value, 3);
  advance(engine);
  assert.equal(engine.block.id, 'major-pair');

  for (const [notes, correct] of [[[64, 60], false], [[72, 76], false], [[60, 64], true]]) {
    act(engine, 'clear');
    play(engine, notes);
    act(engine, 'submit');
    assert.equal(engine.blockState.exercise.correct, correct);
  }
  assert.deepEqual(engine.progress.attempts.filter(attempt => attempt.blockId === 'major-pair').map(attempt => attempt.correct), [false, false, true]);
});

test('restore rejects a different lesson or revision and inconsistent run records', () => {
  const definition = loadPilot('pilot-04-major-triad');
  const engine = new LessonEngine(definition, { runId: 'original' });
  for (let index = 0; index < 5; index++) advance(engine);
  play(engine, [60, 64, 67]);
  act(engine, 'submit');
  const saved = engine.serialize();
  assert.throws(() => new LessonEngine({ ...definition, contentVersion: '2' }, { saved }), /does not match/);
  assert.throws(() => new LessonEngine(loadPilot('pilot-03-two-thirds'), { saved }), /does not match/);
  assert.throws(() => new LessonEngine(definition, { saved: { ...saved, currentBlockId: 'intro' } }), /cursor/);
  assert.throws(() => new LessonEngine(definition, { saved: { ...saved, runId: 'other' } }), /history/);
  assert.throws(() => new LessonEngine(definition, { saved: { ...saved, attempts: [] } }), /recorded attempts/);
  assert.throws(() => new LessonEngine(definition, { saved: { ...saved, stateVersion: 2 } }), /does not match/);
  assert.throws(() => new LessonEngine(definition, { saved: { ...saved, schemaVersion: 2 } }), /invalid/);
  assert.throws(() => loadLesson({ ...definition, prerequisites: ['missing'] }, [definition.id]), /invalid reference missing/);
  assert.throws(() => loadLesson({ ...definition, schemaVersion: 2 }), /supported version is 1/);
});
