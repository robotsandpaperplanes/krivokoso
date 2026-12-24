export type Accent = 0 | 1 | 2 | 3;
export type TempoUnit = 'quarter' | 'eighth' | 'dottedQuarter';
export type RhythmMode = 'metronome' | 'sequencer' | 'practice';

export interface Meter {
  readonly numerator: number;
  readonly denominator: 4 | 8;
  readonly groups: readonly number[];
  readonly tempoUnit: TempoUnit;
  readonly pulseSteps: number;
}

export const RHYTHM_METERS = {
  '4/4': { numerator: 4, denominator: 4, groups: [1, 1, 1, 1], tempoUnit: 'quarter', pulseSteps: 1 },
  '3/4': { numerator: 3, denominator: 4, groups: [1, 1, 1], tempoUnit: 'quarter', pulseSteps: 1 },
  '2/4': { numerator: 2, denominator: 4, groups: [1, 1], tempoUnit: 'quarter', pulseSteps: 1 },
  '6/8': { numerator: 6, denominator: 8, groups: [3, 3], tempoUnit: 'dottedQuarter', pulseSteps: 3 },
  '5/4': { numerator: 5, denominator: 4, groups: [3, 2], tempoUnit: 'quarter', pulseSteps: 1 },
  '6/4': { numerator: 6, denominator: 4, groups: [3, 3], tempoUnit: 'quarter', pulseSteps: 1 },
  '8/8': { numerator: 8, denominator: 8, groups: [3, 3, 2], tempoUnit: 'eighth', pulseSteps: 1 },
} as const satisfies Record<string, Meter>;

for (const meter of Object.values(RHYTHM_METERS)) {
  Object.freeze(meter.groups);
  Object.freeze(meter);
}
Object.freeze(RHYTHM_METERS);

export type MeterId = keyof typeof RHYTHM_METERS;
export const METER_IDS = Object.freeze(Object.keys(RHYTHM_METERS) as MeterId[]);
export const TEMPO_MIN = 40;
export const TEMPO_MAX = 200;

const REFERENCE_EIGHTHS = { eighth: 1, quarter: 2, dottedQuarter: 3 } as const;
const ALTERNATE_GROUPS: Record<MeterId, readonly (readonly number[])[]> = {
  '4/4': [[2, 2]],
  '3/4': [[2, 1], [1, 2]],
  '2/4': [[2]],
  '5/4': [[2, 3]],
  '6/4': [[2, 2, 2]],
  '6/8': [[2, 2, 2]],
  '8/8': [[3, 2, 3], [2, 3, 3], [2, 2, 2, 2]],
};

export function groupingOptions(meterId: MeterId) {
  return [RHYTHM_METERS[meterId].groups, ...ALTERNATE_GROUPS[meterId]].map(groups => [...groups]);
}

export function configureMeter(meterId: MeterId, groups?: readonly number[], tempoUnit?: TempoUnit): Meter {
  if (!Object.hasOwn(RHYTHM_METERS, meterId)) throw new RangeError('Unsupported rhythm meter');
  const meter = RHYTHM_METERS[meterId];
  const grouping = groups ?? meter.groups;
  const reference = tempoUnit ?? meter.tempoUnit;
  if (!grouping.length || [...grouping].some(size => !Number.isInteger(size) || size < 1) ||
      grouping.reduce((sum, size) => sum + size, 0) !== meter.numerator) {
    throw new RangeError('Beat groups must partition one measure');
  }
  const pulseSteps = REFERENCE_EIGHTHS[reference] / (8 / meter.denominator);
  if (!Number.isInteger(pulseSteps) || meter.numerator % pulseSteps !== 0) {
    throw new RangeError('Tempo reference must align with the measure grid');
  }
  return Object.freeze({ ...meter, groups: Object.freeze([...grouping]), tempoUnit: reference, pulseSteps });
}

export interface RhythmPattern {
  /** One stored accent per grid unit, including joined continuations. */
  accents: readonly Accent[];
  /** A true value joins the unit at this index to the following unit. */
  bridges: readonly boolean[];
}

export interface RhythmSegment {
  start: number;
  length: number;
  accent: Accent;
}

export function groupStarts(meter: Meter) {
  let next = 0;
  return meter.groups.map((length) => {
    const start = next;
    next += length;
    return start;
  });
}

export function defaultPattern(meter: Meter): RhythmPattern {
  const starts = groupStarts(meter);
  return {
    accents: Array.from({ length: meter.numerator }, (_, index): Accent =>
      index === 0 ? 3 : starts.includes(index) && meter.groups.some(size => size > 1) ? 2 : 1),
    bridges: Array.from({ length: meter.numerator - 1 }, () => false),
  };
}

export function rhythmSegments(meter: Meter, pattern: RhythmPattern): RhythmSegment[] {
  const segments: RhythmSegment[] = [];
  let start = 0;
  for (let end = 0; end < meter.numerator; end += 1) {
    if (end < meter.numerator - 1 && pattern.bridges[end]) continue;
    segments.push({ start, length: end - start + 1, accent: pattern.accents[start] ?? 0 });
    start = end + 1;
  }
  return segments;
}

export type Duration = 'eighth' | 'quarter' | 'dottedQuarter' | 'half' | 'dottedHalf' | 'whole' | 'measure';
export interface NotationMark {
  start: number;
  length: number;
  duration: Duration;
  rest: boolean;
  tiedToNext: boolean;
}

const DURATIONS = [
  { eighths: 8, duration: 'whole' },
  { eighths: 6, duration: 'dottedHalf' },
  { eighths: 4, duration: 'half' },
  { eighths: 3, duration: 'dottedQuarter' },
  { eighths: 2, duration: 'quarter' },
  { eighths: 1, duration: 'eighth' },
] as const;

/** A single attack may be spelled with multiple tied symbols to expose metric boundaries. */
export function spellRhythm(meter: Meter, segments: readonly RhythmSegment[]): NotationMark[] {
  const starts = groupStarts(meter).slice(1);
  const unit = 8 / meter.denominator;
  return segments.flatMap(({ start, length, accent }) => {
    const rest = accent === 0;
    if (rest && length === meter.numerator) {
      return [{ start, length, rest, duration: 'measure', tiedToNext: false }];
    }
    const end = start + length;
    const wholeNote = !rest && start === 0 && length === 4 && meter.numerator === 4 && meter.denominator === 4;
    const boundaries = meter.groups.some(size => size > 1) && !wholeNote ? starts
      : meter.numerator === 4 && (rest || start % 2 !== 0) ? [2] : [];
    const cuts = [...boundaries.filter((point) => point > start && point < end), end];
    const marks: NotationMark[] = [];
    let cursor = start;
    for (const cut of cuts) {
      while (cursor < cut) {
        const { duration, eighths } = DURATIONS.find((value) =>
          value.eighths % unit === 0 && value.eighths <= (cut - cursor) * unit)!;
        const span = eighths / unit;
        marks.push({ start: cursor, length: span, rest, duration, tiedToNext: !rest && cursor + span < end });
        cursor += span;
      }
    }
    return marks;
  });
}

export interface RhythmAttack {
  readonly step: number;
  readonly length: number;
  readonly accent: Exclude<Accent, 0>;
}

export interface RhythmClick {
  readonly step: number;
  readonly accent: Exclude<Accent, 0>;
}

interface RhythmRunOptions {
  id: number;
  patternRevision: number;
  meterId: MeterId;
  bpm: number;
  mode: RhythmMode;
  guide: boolean;
  pattern: RhythmPattern;
  groups?: readonly number[];
  tempoUnit?: TempoUnit;
  practiceBars?: number;
  countInBars?: number;
}

export interface RhythmRunConfig {
  readonly id: number;
  readonly patternRevision: number;
  readonly meterId: MeterId;
  readonly meter: Meter;
  readonly bpm: number;
  readonly mode: RhythmMode;
  readonly guide: boolean;
  readonly pattern: Readonly<RhythmPattern>;
  readonly secondsPerStep: number;
  readonly attacks: readonly RhythmAttack[];
  readonly guideClicks: readonly RhythmClick[];
  readonly countInSteps: number;
  readonly totalSteps: number | null;
}

export function createRhythmRun({
  id, patternRevision, meterId, bpm, mode, guide, pattern, groups, tempoUnit,
  practiceBars = 2, countInBars = 0,
}: RhythmRunOptions): RhythmRunConfig {
  const meter = configureMeter(meterId, groups, tempoUnit);
  if (!Number.isFinite(bpm) || bpm < TEMPO_MIN || bpm > TEMPO_MAX) throw new RangeError('Invalid rhythm tempo');
  if (!Number.isSafeInteger(id) || id < 0 || !Number.isSafeInteger(patternRevision) || patternRevision < 0 ||
      !['metronome', 'sequencer', 'practice'].includes(mode) || typeof guide !== 'boolean') {
    throw new RangeError('Invalid rhythm run');
  }
  if (![practiceBars, countInBars].every(bars => Number.isSafeInteger(bars) && bars >= 0 && bars <= 64) ||
      (mode === 'practice' && practiceBars === 0) || (mode !== 'practice' && countInBars > 0)) {
    throw new RangeError('Invalid practice length');
  }
  if (pattern.accents.length !== meter.numerator || [...pattern.accents].some(value => ![0, 1, 2, 3].includes(value)) ||
      pattern.bridges.length !== meter.numerator - 1 || [...pattern.bridges].some(value => typeof value !== 'boolean')) {
    throw new RangeError('Pattern must cover one measure');
  }
  const snapshot = Object.freeze({
    accents: Object.freeze([...pattern.accents]),
    bridges: Object.freeze(pattern.bridges.map(joined => mode !== 'metronome' && joined)),
  });
  const attacks = rhythmSegments(meter, snapshot).flatMap(({ start, length, accent }) =>
    accent ? [Object.freeze({ step: start, length, accent })] : []);
  const starts = groupStarts(meter);
  const guideClicks = Array.from({ length: meter.numerator / meter.pulseSteps }, (_, pulse): RhythmClick => {
    const step = pulse * meter.pulseSteps;
    return Object.freeze({ step, accent: step === 0 ? 3 : starts.includes(step) && meter.groups.some(size => size > 1) ? 2 : 1 });
  });
  return Object.freeze({
    id, patternRevision, meterId, meter, bpm, mode, guide, pattern: snapshot,
    secondsPerStep: 60 / bpm / meter.pulseSteps,
    attacks: Object.freeze(attacks), guideClicks: Object.freeze(guideClicks),
    countInSteps: countInBars * meter.numerator,
    totalSteps: mode === 'practice' ? (practiceBars + countInBars) * meter.numerator : null,
  });
}

/** Expected sounding pattern attacks, in milliseconds from the transport epoch. */
export function rhythmPracticeTargets(run: RhythmRunConfig) {
  if (run.totalSteps === null) return [];
  const bars = (run.totalSteps - run.countInSteps) / run.meter.numerator;
  return Array.from({ length: bars }, (_, bar) => run.attacks.map(({ step }) =>
    (run.countInSteps + bar * run.meter.numerator + step) * run.secondsPerStep * 1000)).flat();
}
