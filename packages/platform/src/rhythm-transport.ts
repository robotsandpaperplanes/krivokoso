import type { RhythmRunConfig } from '@nota/core/rhythm';
import type { KitAudio } from './kit-audio.js';

export type RhythmStatus = 'starting' | 'playing' | 'complete' | 'stopped' | 'unavailable' | 'interrupted';

export interface RhythmSnapshot {
  readonly config: RhythmRunConfig;
  readonly status: RhythmStatus;
  readonly step: number | undefined;
  readonly attack: boolean;
  readonly guidePulse: boolean;
  readonly elapsedMs: number;
}

export interface RhythmRun {
  getSnapshot(): RhythmSnapshot;
  /** Convert a monotonic DOM input timestamp to milliseconds from the transport epoch. */
  tapTime(inputTimeMs: number): number | undefined;
  stop(): void;
}

const LOOKAHEAD_SECONDS = 1;
const WAKE_MS = 25;
const START_LEAD_SECONDS = 0.075;
const MIN_LEAD_SECONDS = 0.004;
const INPUT_SETTLE_SECONDS = 0.18;
const CLICK_LEVEL = { 1: 0.48, 2: 0.74, 3: 1 } as const;

/** Audio rendering continues through short main-thread stalls. Late wakeups skip
 * expired loop steps and invalidate a practice round that lost its reference. */
export function createRhythmTransport(config: RhythmRunConfig) {
  const { meter, attacks, countInSteps, guide, guideClicks, mode, secondsPerStep, totalSteps } = config;
  const attacksByStep = new Map(attacks.map(attack => [attack.step, attack]));
  const clicksByStep = new Map(guideClicks.map(click => [click.step, click]));
  const nodes = new Set<() => void>();
  const duration = totalSteps === null ? Infinity : totalSteps * secondsPerStep;
  let context: AudioContext | undefined;
  let epoch = 0;
  let nextStep = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let settled: Exclude<RhythmStatus, 'starting' | 'playing'> | undefined;
  let stoppedAt = 0;
  let missedFrom = 0;
  let missedTo = 0;

  function outputTime(inputTimeMs: number) {
    if (!context) return undefined;
    const now = performance.now();
    const { contextTime, performanceTime } = context.getOutputTimestamp?.() ?? {};
    if (typeof contextTime === 'number' && typeof performanceTime === 'number' &&
        Number.isFinite(contextTime) && Number.isFinite(performanceTime) && (contextTime > 0 || performanceTime > 0)) {
      return Math.min(context.currentTime, contextTime + (inputTimeMs - performanceTime) / 1000);
    }
    return context.currentTime + (inputTimeMs - now) / 1000;
  }

  function elapsed(inputTimeMs = performance.now()) {
    return (outputTime(inputTimeMs) ?? epoch) - epoch;
  }

  function end(status: NonNullable<typeof settled>) {
    if (settled) return;
    stoppedAt = status === 'complete' ? duration : Math.max(0, Math.min(duration, elapsed()));
    settled = status;
    clearTimeout(timer);
    for (const cancel of nodes) cancel();
  }

  function schedule(audio: KitAudio) {
    if (!context || settled) return;
    if (context.state !== 'running') { end('interrupted'); return; }
    const now = context.currentTime;
    const firstFuture = Math.max(0, Math.ceil((now + MIN_LEAD_SECONDS - epoch) / secondsPerStep));
    if (nextStep < firstFuture && nextStep < (totalSteps ?? Infinity)) {
      if (mode === 'practice') { end('interrupted'); return; }
      missedFrom = nextStep;
      missedTo = firstFuture;
      nextStep = firstFuture;
    }
    try {
      while (nextStep < (totalSteps ?? Infinity)) {
        const at = epoch + nextStep * secondsPerStep;
        if (at >= now + LOOKAHEAD_SECONDS) break;
        const step = nextStep % meter.numerator;
        const countingIn = nextStep < countInSteps;
        const click = clicksByStep.get(step);
        const attack = countingIn ? undefined : attacksByStep.get(step);
        if (attack) {
          if (mode === 'metronome') audio.rhythmClick(at, attack.accent, nodes, CLICK_LEVEL[attack.accent]);
          else audio.rhythmNote(at, attack.length * secondsPerStep, attack.accent, nodes);
        }
        if (click && (countingIn || (guide && mode !== 'metronome'))) {
          audio.rhythmClick(at, click.accent, nodes, attack ? 0.5 : 1);
        }
        nextStep++;
      }
    } catch {
      end('unavailable');
      return;
    }
    if (nextStep < (totalSteps ?? Infinity)) timer = setTimeout(() => schedule(audio), WAKE_MS);
  }

  function begin(audio: KitAudio) {
    if (settled || context || audio.context?.state !== 'running') return;
    context = audio.context;
    epoch = context.currentTime + START_LEAD_SECONDS;
    schedule(audio);
  }

  const handle: RhythmRun = {
    getSnapshot() {
      if (!settled && context && context.state !== 'running') end('interrupted');
      const position = settled ? stoppedAt : elapsed();
      if (!settled && totalSteps !== null && position >= duration) {
        if (nextStep < totalSteps) end('interrupted');
        else if (position >= duration + INPUT_SETTLE_SECONDS) end('complete');
      }
      const stepIndex = Math.floor(position / secondsPerStep);
      const playing = !settled && !!context && position >= 0;
      const scheduled = stepIndex < nextStep && (stepIndex < missedFrom || stepIndex >= missedTo);
      const step = playing && scheduled ? stepIndex % meter.numerator : undefined;
      const countingIn = stepIndex < countInSteps;
      return {
        config, status: settled ?? (playing ? 'playing' : 'starting'),
        elapsedMs: (settled ? stoppedAt : position) * 1000,
        step,
        attack: step !== undefined && !countingIn && attacksByStep.has(step),
        guidePulse: step !== undefined && (guide || countingIn) && clicksByStep.has(step) &&
          position - stepIndex * secondsPerStep < Math.min(0.11, secondsPerStep / 2),
      };
    },
    tapTime(inputTimeMs) {
      if (!context || settled || context.state !== 'running' || !Number.isFinite(inputTimeMs)) return undefined;
      return elapsed(inputTimeMs) * 1000;
    },
    stop: () => end('stopped'),
  };
  return { handle, begin, unavailable: () => end('unavailable'), interrupt: () => end('interrupted') };
}
