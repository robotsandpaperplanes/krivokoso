export type TapSource = 'pointer' | 'keyboard';

export interface RhythmTap {
  readonly timeMs: number;
  readonly source: TapSource;
}

export interface RhythmMatch {
  readonly expectedMs: number;
  readonly tapMs: number | null;
  readonly deviationMs: number | null;
  readonly source: TapSource | null;
}

export function rhythmTimingWindow(secondsPerStep: number) {
  return Math.min(120, secondsPerStep * 450);
}

/**
 * Targets come from the integer grid and their windows must be disjoint.
 * The closest tap wins each window, with the earlier tap winning an exact tie.
 * A stopped round keeps taps for sounded targets and only marks a miss after
 * the matching window closes.
 */
export function assessRhythmTiming(
  targetsMs: readonly number[], taps: readonly RhythmTap[],
  { windowMs, elapsedMs = Infinity }: { windowMs: number; elapsedMs?: number },
) {
  if (!Number.isFinite(windowMs) || windowMs < 0 || Number.isNaN(elapsedMs) ||
      targetsMs.some((target, index) => !Number.isFinite(target) ||
        (index > 0 && target - targetsMs[index - 1] <= 2 * windowMs))) {
    throw new RangeError('Rhythm assessment needs ordered, non-overlapping timing windows');
  }
  const observed = taps.filter(tap => Number.isFinite(tap.timeMs) && tap.timeMs <= elapsedMs)
    .sort((a, b) => a.timeMs - b.timeMs);
  const extraTaps: RhythmTap[] = [];
  const matches: RhythmMatch[] = [];
  let next = 0;
  for (const expectedMs of targetsMs) {
    if (expectedMs > elapsedMs) break;
    while (observed[next]?.timeMs < expectedMs - windowMs) extraTaps.push(observed[next++]);
    let best: RhythmTap | undefined;
    while (observed[next]?.timeMs <= expectedMs + windowMs) {
      const tap = observed[next++];
      if (!best || Math.abs(tap.timeMs - expectedMs) < Math.abs(best.timeMs - expectedMs)) {
        if (best) extraTaps.push(best);
        best = tap;
      } else extraTaps.push(tap);
    }
    if (best || expectedMs + windowMs <= elapsedMs) matches.push({
      expectedMs, tapMs: best?.timeMs ?? null, deviationMs: best ? best.timeMs - expectedMs : null,
      source: best?.source ?? null,
    });
  }
  extraTaps.push(...observed.slice(next));
  return { matches, extraTaps: extraTaps.sort((a, b) => a.timeMs - b.timeMs), windowMs };
}
