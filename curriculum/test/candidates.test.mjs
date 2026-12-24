import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadLesson } from '@nota/core/content';
import { LessonEngine } from '@nota/core/lesson';
import { createRhythmRun, defaultPattern, RHYTHM_METERS, rhythmPracticeTargets } from '@nota/core/rhythm';
import intervalsEn from '../unpublished/candidates/intervals.en.json' with { type: 'json' };
import intervalsRu from '../unpublished/candidates/intervals.ru.json' with { type: 'json' };
import rhythmEn from '../unpublished/candidates/rhythm.en.json' with { type: 'json' };
import rhythmRu from '../unpublished/candidates/rhythm.ru.json' with { type: 'json' };
import pilot from '../content/pilot.json' with { type: 'json' };

// Only these prose fields can differ across authored languages. Pitches, written
// diagram labels, answer IDs, requirements, and timing configurations must agree.
const languageFields = new Set(['title', 'description', 'objectives', 'objective', 'instructions', 'hints', 'text', 'details', 'term', 'label', 'feedback']);
const teachingContract = lesson => JSON.parse(JSON.stringify(lesson, (key, value) => languageFields.has(key) ? undefined : value));
const allIds = [...intervalsEn, ...rhythmEn].map(lesson => lesson.id);

function complete(lesson) {
  const engine = new LessonEngine(lesson, { runId: 'curriculum-review' });
  for (const block of lesson.blocks) {
    assert.equal(engine.block.id, block.id);
    if (block.completion === 'acknowledge') engine.act({ type: 'acknowledge' });
    if (block.completion === 'interaction') {
      if (block.type === 'comparison') {
        engine.act({ type: 'interact', example: 0 });
        engine.act({ type: 'interact', example: 1 });
      } else engine.act({ type: 'interact' });
    }
    if (block.completion === 'correct') {
      const exercise = lesson.exercises[block.config.exerciseId];
      if (exercise.type === 'choice') {
        const wrong = exercise.interaction.options.find(option => option.value !== exercise.answer);
        engine.act({ type: 'choice', value: wrong.value });
        engine.act({ type: 'submit' });
        assert(!engine.canAdvance, 'wrong answer must not complete the block');
        engine.act({ type: 'choice', value: exercise.answer });
      } else exercise.answer.forEach(midi => engine.act({ type: 'note', midi }));
      engine.act({ type: 'submit' });
    }
    assert(engine.canAdvance || engine.progress.complete, `${lesson.id} / ${block.id}`);
    engine.act({ type: 'next' });
  }
  assert(engine.progress.complete);
  return engine.serialize();
}

for (const [title, source, translation, size] of [
  ['Intervals', intervalsEn, intervalsRu, 5], ['Rhythm & Time', rhythmEn, rhythmRu, 7],
]) test(`${title} is unpublished, bilingual, reachable and independently completable`, () => {
  assert.equal(source.length, size);
  assert.equal(translation.length, size);
  for (const [index, raw] of source.entries()) {
    const en = loadLesson(raw, allIds);
    const ru = loadLesson(translation[index], allIds);
    assert.deepEqual(teachingContract(en), teachingContract(ru));
    assert.deepEqual(en.prerequisites, index ? [source[index - 1].id] : []);
    assert.equal(en.provenance.status, 'prototype');
    assert.equal(en.assessment, undefined);
    assert.notEqual(en.title, ru.title);
    for (const types of [
      ['explanation', 'introduction'], ['interactive-demonstration', 'comparison'], ['guided-practice', 'independent-practice'],
    ]) {
      assert(en.blocks.some(block => types.includes(block.type)), `${en.id} lacks ${types.join(' or ')}`);
    }
    assert(en.blocks.some(block => (block.type === 'independent-practice' || block.type === 'knowledge-check') &&
      !en.exercises[block.config.exerciseId].hints.length));
    const saved = complete(en);
    assert.deepEqual(complete(ru), saved, 'localized choices produce the same session and evidence');
    assert(new LessonEngine(ru, { saved }).progress.complete);
  }
  assert.equal(new Set(allIds).size, allIds.length);
  assert(!pilot.lessons.some(lesson => allIds.includes(lesson.id)));
});

test('rhythm demonstrations use exactly the canonical grid, voice projection and practice targets', () => {
  const demos = rhythmEn.flatMap(lesson => lesson.blocks.map(block => block.config)).filter(config => config.component === 'rhythm');
  for (const demo of demos) {
    const fallback = defaultPattern(RHYTHM_METERS[demo.meter]);
    const run = createRhythmRun({ id: 1, patternRevision: 0, meterId: demo.meter, bpm: demo.bpm, mode: demo.mode,
      guide: demo.guide ?? true, pattern: { accents: demo.accents ?? fallback.accents, bridges: demo.bridges ?? fallback.bridges },
      countInBars: demo.mode === 'practice' ? 1 : 0 });
    assert(run.attacks.length > 0);
    if (demo.mode === 'practice') assert(rhythmPracticeTargets(run).length > 0);
  }
  const invalid = structuredClone(rhythmEn[0]);
  const demo = invalid.blocks.find(block => block.config.component === 'rhythm').config;
  Object.assign(demo, { meter: '7/8', bpm: 40.1, mode: 'unknown', accents: [4], bridges: [1], guide: 'off' });
  assert.throws(() => loadLesson(invalid), /config.meter.*\n.*config.bpm.*\n.*config.mode.*\n.*config.guide.*\n.*config.accents.*\n.*config.bridges/);
});
