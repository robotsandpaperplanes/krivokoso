export const RHYTHM_METERS = /** @type {const} */ ({
  '4/4': { numerator: 4, denominator: 4, groups: [1, 1, 1, 1], tempoUnit: 'quarter', pulseSteps: 1 },
  '3/4': { numerator: 3, denominator: 4, groups: [1, 1, 1], tempoUnit: 'quarter', pulseSteps: 1 },
  '2/4': { numerator: 2, denominator: 4, groups: [1, 1], tempoUnit: 'quarter', pulseSteps: 1 },
  '6/8': { numerator: 6, denominator: 8, groups: [3, 3], tempoUnit: 'dottedQuarter', pulseSteps: 3 },
  '5/4': { numerator: 5, denominator: 4, groups: [3, 2], tempoUnit: 'quarter', pulseSteps: 1 },
  '6/4': { numerator: 6, denominator: 4, groups: [3, 3], tempoUnit: 'quarter', pulseSteps: 1 },
  '8/8': { numerator: 8, denominator: 8, groups: [3, 3, 2], tempoUnit: 'eighth', pulseSteps: 1 },
});

for (const meter of Object.values(RHYTHM_METERS)) {
  Object.freeze(meter.groups);
  Object.freeze(meter);
}
Object.freeze(RHYTHM_METERS);

export const TEMPO_MIN = 40;
export const TEMPO_MAX = 200;

export const RHYTHM_MODES = Object.freeze(['metronome', 'sequencer', 'practice']);
