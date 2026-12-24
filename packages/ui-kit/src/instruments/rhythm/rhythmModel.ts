import type { MeterId } from '@nota/core/rhythm';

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

export type TimingResult = TimingExample & (
  { provenance: 'fixture' } | { provenance: 'measured'; windowMs: number }
);
