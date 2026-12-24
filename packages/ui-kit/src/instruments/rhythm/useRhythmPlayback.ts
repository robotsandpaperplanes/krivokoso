import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { rhythmPracticeTargets } from '@nota/core/rhythm';
import type { RhythmRunConfig } from '@nota/core/rhythm';
import { assessRhythmTiming, rhythmTimingWindow } from '@nota/core/rhythm-assessment';
import type { RhythmTap } from '@nota/core/rhythm-assessment';
import type { AudioService, RhythmRun, RhythmSnapshot, RhythmStatus } from '@nota/platform/audio';
import type { PracticeInput } from './RhythmControls';
import type { TimingResult } from './rhythmModel';

export type RhythmAudio = Pick<AudioService, 'startRhythm' | 'drum'>;

type Projection = Pick<RhythmSnapshot, 'status' | 'step' | 'guidePulse' | 'attack'> & { countingIn: boolean };
const STOPPED: Projection = { status: 'stopped', step: undefined, guidePulse: false, attack: false, countingIn: false };

interface PracticeSession {
  handle: RhythmRun;
  config: RhythmRunConfig;
  taps: RhythmTap[];
  countInMs: number;
  windowMs: number;
}

function measuredTiming({ config, taps, countInMs, windowMs }: PracticeSession, elapsedMs: number): TimingResult | undefined {
  if (config.totalSteps === null || elapsedMs < countInMs) return;
  elapsedMs = Math.min(elapsedMs, config.totalSteps * config.secondsPerStep * 1000);
  const { matches, extraTaps } = assessRhythmTiming(rhythmPracticeTargets(config), taps, { windowMs, elapsedMs });
  if (!matches.length && !extraTaps.length && elapsedMs < config.totalSteps * config.secondsPerStep * 1000) return;
  return {
    provenance: 'measured', meter: config.meterId, bpm: config.bpm, windowMs,
    durationMs: Math.max(1, elapsedMs - countInMs),
    matches: matches.map(({ expectedMs, tapMs }) => ({
      expectedMs: expectedMs - countInMs, tapMs: tapMs === null ? null : tapMs - countInMs,
    })),
    extraTapsMs: extraTaps.map(tap => tap.timeMs - countInMs),
  };
}

export function useRhythmPlayback(audio: RhythmAudio, disabled: boolean) {
  const [projection, setProjection] = useState(STOPPED);
  const currentProjection = useRef(STOPPED);
  const [tapCount, setTapCount] = useState(0);
  const [result, setResult] = useState<TimingResult>();
  const active = useRef<PracticeSession | undefined>(undefined);
  const frame = useRef(0);

  const publish = useCallback((next: Projection) => {
    const old = currentProjection.current;
    if (old.status === next.status && old.step === next.step && old.guidePulse === next.guidePulse &&
        old.attack === next.attack && old.countingIn === next.countingIn) return;
    currentProjection.current = next;
    setProjection(next);
  }, []);

  const cancel = useCallback(() => {
    cancelAnimationFrame(frame.current);
    active.current?.handle.stop();
    active.current = undefined;
  }, []);

  const stop = useCallback((keepResults: boolean) => {
    const run = active.current;
    if (run && keepResults) {
      const snapshot = run.handle.getSnapshot();
      if (snapshot.status === 'playing' || snapshot.status === 'complete') {
        setResult(measuredTiming(run, snapshot.elapsedMs));
      }
    }
    cancel();
    if (!keepResults) {
      setResult(undefined);
      setTapCount(0);
    }
    publish(STOPPED);
  }, [cancel, publish]);

  useLayoutEffect(() => cancel, [audio, cancel]);
  useLayoutEffect(() => { if (disabled) stop(false); }, [disabled, stop]);

  function start(config: RhythmRunConfig) {
    stop(false);
    const handle = audio.startRhythm(config);
    const run: PracticeSession = {
      handle, config, taps: [], countInMs: config.countInSteps * config.secondsPerStep * 1000,
      windowMs: rhythmTimingWindow(config.secondsPerStep),
    };
    active.current = run;
    function update() {
      if (active.current !== run) return;
      const { status, step, guidePulse, attack, elapsedMs } = handle.getSnapshot();
      publish({ status, step, guidePulse, attack, countingIn: status === 'playing' && elapsedMs < run.countInMs });
      if (status === 'starting' || status === 'playing') frame.current = requestAnimationFrame(update);
      else {
        active.current = undefined;
        if (status === 'complete') setResult(measuredTiming(run, elapsedMs));
      }
    }
    update();
  }

  function tap({ timestampMs, source }: PracticeInput) {
    audio.drum();
    const run = active.current;
    if (!run) {
      setTapCount(count => count + 1);
      return;
    }
    const timeMs = run.handle.tapTime(timestampMs);
    if (timeMs === undefined || timeMs < Math.max(0, run.countInMs - run.windowMs) ||
        run.config.totalSteps === null || timeMs >= run.config.totalSteps * run.config.secondsPerStep * 1000) return;
    run.taps.push({ timeMs, source });
    setTapCount(run.taps.length);
  }

  return { projection, tapCount, result, start, stop, tap };
}
