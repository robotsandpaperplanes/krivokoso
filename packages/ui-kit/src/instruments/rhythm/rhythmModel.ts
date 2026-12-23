export type Accent = 0 | 1 | 2 | 3;
export type TempoUnit = 'quarter' | 'eighth' | 'dottedQuarter';
export type RhythmMode = 'metronome' | 'sequencer' | 'practice';

export interface Meter {
  numerator: number;
  denominator: 4 | 8;
  groups: readonly number[];
  tempoUnit: TempoUnit;
  pulseSteps: number;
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

export type MeterId = keyof typeof RHYTHM_METERS;
export const METER_IDS = Object.keys(RHYTHM_METERS) as MeterId[];
export const TEMPO_MIN = 40;
export const TEMPO_MAX = 200;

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
      index === 0 ? 3 : starts.includes(index) && meter.groups[0] > 1 ? 2 : 1),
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
    const boundaries = meter.groups[0] > 1 ? starts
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

export interface TimingMatch {
  expectedMs: number;
  /** Null represents a missed onset. */
  tapMs: number | null;
}

export interface TimingExample {
  meter: MeterId;
  bpm: number;
  durationMs: number;
  matches: readonly TimingMatch[];
  extraTapsMs: readonly number[];
}
