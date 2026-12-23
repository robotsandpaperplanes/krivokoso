import assert from 'node:assert/strict';
import { test } from 'node:test';
import { configureMeter, createRhythmRun, defaultPattern, groupStarts, groupingOptions, rhythmPracticeTargets,
  rhythmSegments, spellRhythm } from '@nota/core/rhythm';
import { assessRhythmTiming, rhythmTimingWindow } from '@nota/core/rhythm-assessment';

const meterCases = [
  ['4/4', 4, 'quarter', 1], ['3/4', 3, 'quarter', 1], ['2/4', 2, 'quarter', 1],
  ['6/8', 6, 'dottedQuarter', 3], ['5/4', 5, 'quarter', 1], ['6/4', 6, 'quarter', 1], ['8/8', 8, 'eighth', 1],
];

for (const [meterId, steps, unit, pulseSteps] of meterCases) {
  test(`${meterId} derives grid, group and practice times from its ${unit} pulse`, () => {
    for (const groups of groupingOptions(meterId)) {
      const meter = configureMeter(meterId, groups);
      assert.equal(meter.tempoUnit, unit);
      assert.equal(meter.pulseSteps, pulseSteps);
      const base = { id: 1, patternRevision: 0, meterId, bpm: 120, mode: 'practice', guide: true,
        pattern: defaultPattern(meter), groups, countInBars: 1 };
      const run = createRhythmRun(base);
      assert.equal(run.secondsPerStep, 0.5 / pulseSteps);
      assert.equal(run.countInSteps, steps);
      assert.equal(run.totalSteps, steps * 3);
      assert.equal(run.guideClicks.length, steps / pulseSteps);
      assert.deepEqual(run.guideClicks.map(click => click.step), Array.from({ length: steps / pulseSteps }, (_, i) => i * pulseSteps));
      assert.equal(rhythmPracticeTargets(run).length, steps * 2);
      assert.equal(rhythmPracticeTargets(run)[0], steps * 500 / pulseSteps);
      assert.equal(createRhythmRun({ ...base, bpm: 60 }).secondsPerStep, 2 * run.secondsPerStep);
      assert(groupStarts(meter).at(-1) < steps);
    }
  });
}

test('joins preserve underlying accents, spell ties across groups and project one attack and release', () => {
  const meterId = '8/8', meter = configureMeter(meterId);
  const pattern = { accents: [3, 0, 0, 1, 0, 2, 0, 0], bridges: [true, true, true, false, false, false, true] };
  const base = { id: 1, patternRevision: 3, meterId, bpm: 100, mode: 'practice', guide: false, pattern };
  const run = createRhythmRun(base);
  const marks = spellRhythm(meter, rhythmSegments(meter, pattern));
  assert.deepEqual(marks.slice(0, 2).map(mark => [mark.duration, mark.tiedToNext]), [['dottedQuarter', true], ['eighth', false]]);
  assert(marks.filter(mark => mark.rest).every(mark => !mark.tiedToNext));
  assert.deepEqual(run.attacks, [{ step: 0, length: 4, accent: 3 }, { step: 5, length: 1, accent: 2 }]);
  assert.deepEqual(rhythmPracticeTargets(run), [0, 3000, 4800, 7800]);
  const clickRun = createRhythmRun({ ...base, mode: 'metronome' });
  assert.deepEqual(clickRun.attacks.map(({ step }) => step), [0, 3, 5]);
  assert.equal(clickRun.totalSteps, null);
  pattern.accents[0] = 0;
  pattern.bridges[0] = false;
  assert.equal(run.pattern.accents[0], 3);
  assert.equal(run.pattern.bridges[0], true);
  assert(Object.isFrozen(run.meter.groups) && Object.isFrozen(run.attacks[0]));
});

test('notation and validated grouping cover whole notes, full-bar rests, and additive alternatives', () => {
  const meter = configureMeter('4/4', [2, 2]);
  assert.equal(spellRhythm(meter, [{ start: 0, length: 4, accent: 3 }])[0].duration, 'whole');
  assert.equal(spellRhythm(meter, [{ start: 0, length: 4, accent: 0 }])[0].duration, 'measure');
  assert.deepEqual(groupStarts(configureMeter('5/4', [2, 3])), [0, 2]);
  assert.throws(() => configureMeter('6/8', [3, 2]), RangeError);
  assert.throws(() => configureMeter('3/4', [3], 'eighth'), RangeError);
  assert.throws(() => configureMeter('7/8'), RangeError);
  assert.throws(() => createRhythmRun({ id: 1, patternRevision: 0, meterId: '4/4', bpm: 120, mode: 'sequencer',
    guide: false, pattern: { accents: [0, 1, 2, 3], bridges: [] } }), RangeError);
});

test('practice resolves signed deviations, misses and extra taps one to one', () => {
  const tap = (timeMs, source = 'pointer') => ({ timeMs, source });
  const taps = [tap(530), tap(91, 'keyboard'), tap(93), tap(322), tap(79), tap(501)];
  const result = assessRhythmTiming([100, 300, 500, 700], taps, { windowMs: 25 });
  assert.deepEqual(result.matches.map(match => match.deviationMs), [-7, 22, 1, null]);
  assert.deepEqual(result.extraTaps, [tap(79), tap(91, 'keyboard'), tap(530)]);
  const incomplete = assessRhythmTiming([100, 300, 500], [tap(100), tap(175), tap(308)], { windowMs: 25, elapsedMs: 310 });
  assert.deepEqual(incomplete.matches.map(match => match.tapMs), [100, 308]);
  assert.deepEqual(incomplete.extraTaps, [tap(175)]);
  const ties = assessRhythmTiming([100], [tap(125), tap(75)], { windowMs: 25 });
  assert.equal(ties.matches[0].tapMs, 75);
  assert.deepEqual(ties.extraTaps, [tap(125)]);
  assert.equal(rhythmTimingWindow(0.1), 45);
  assert.equal(rhythmTimingWindow(1), 120);
});
