import { useEffect, useRef, useState } from 'react';
import { Button, SegmentedControl, Switch } from '../../primitives';
import { InstrumentViewport } from '../Instrument';
import { PracticePad, TempoControl, TimeSignatureSelector, TransportControls } from './RhythmControls';
import { RhythmSequencer } from './RhythmSequencer';
import { TimingComparison } from './TimingComparison';
import { defaultPattern, RHYTHM_METERS, TEMPO_MAX, TEMPO_MIN } from './rhythmModel';
import type { Accent, MeterId, RhythmMode, RhythmPattern, TimingExample } from './rhythmModel';
import { useRhythmCopy } from './rhythmCopy';
import styles from './Rhythm.module.css';

const NO_BRIDGES: readonly boolean[] = [];

export interface RhythmPlaygroundProps {
  initialMeter?: MeterId;
  initialBpm?: number;
  initialMode?: RhythmMode;
  /** Initial edits for the initial meter. Other meters are seeded independently. */
  initialPattern?: RhythmPattern;
  /** Optional Storybook fixture. Pad taps never change the example. */
  timingExample?: TimingExample;
  showTimingInitially?: boolean;
  disabled?: boolean;
  /** Supply a shared viewport around this instrument when composing a switching host. */
  withinViewport?: boolean;
}

/** Interactive one-measure instrument prototype with an unscheduled visual cursor. */
export function RhythmPlayground({
  initialMeter = '4/4', initialBpm = 96, initialMode = 'sequencer', initialPattern,
  timingExample, showTimingInitially = false, disabled = false, withinViewport = false,
}: RhythmPlaygroundProps) {
  const copy = useRhythmCopy();
  const [meterId, setMeterId] = useState(initialMeter);
  const [bpm, setBpm] = useState(() => Math.max(TEMPO_MIN, Math.min(TEMPO_MAX, Math.round(initialBpm))));
  const [mode, setMode] = useState<RhythmMode>(initialMode);
  const [patterns, setPatterns] = useState<Partial<Record<MeterId, RhythmPattern>>>(() => {
    if (!initialPattern) return {};
    const preset = defaultPattern(RHYTHM_METERS[initialMeter]);
    return { [initialMeter]: {
      accents: preset.accents.map((accent, index) => initialPattern.accents[index] ?? accent),
      bridges: preset.bridges.map((_, index) => Boolean(initialPattern.bridges[index])),
    } };
  });
  const [metronome, setMetronome] = useState(true);
  const [startTime, setStartTime] = useState<number>();
  const [position, setPosition] = useState({ step: 0, pulse: true });
  const [tapCount, setTapCount] = useState(0);
  const [showTiming, setShowTiming] = useState(showTimingInitially);
  const meter = RHYTHM_METERS[meterId];
  const pattern = patterns[meterId] ?? defaultPattern(meter);
  const visiblePattern = mode === 'metronome' ? { ...pattern, bridges: NO_BRIDGES } : pattern;
  const playing = startTime !== undefined && !disabled;
  const frame = useRef(0);

  useEffect(() => {
    if (disabled) setStartTime(undefined);
  }, [disabled]);

  useEffect(() => {
    if (startTime === undefined || disabled) return;
    const stepMs = 60_000 / (bpm * meter.pulseSteps);
    let previousStep = -1;
    let previousPulse = false;
    const tick = (now: number) => {
      const elapsed = Math.max(0, now - startTime);
      const step = Math.floor(elapsed / stepMs) % meter.numerator;
      const pulse = step % meter.pulseSteps === 0 && elapsed % stepMs < Math.min(110, stepMs / 2);
      if (step !== previousStep || pulse !== previousPulse) {
        setPosition({ step, pulse });
        previousStep = step;
        previousPulse = pulse;
      }
      frame.current = requestAnimationFrame(tick);
    };
    const stop = () => setStartTime(undefined);
    const visibility = () => { if (document.hidden) stop(); };
    frame.current = requestAnimationFrame(tick);
    window.addEventListener('blur', stop);
    window.addEventListener('pagehide', stop);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      cancelAnimationFrame(frame.current);
      window.removeEventListener('blur', stop);
      window.removeEventListener('pagehide', stop);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, [bpm, disabled, meter, startTime]);

  const changeMeter = (value: MeterId) => {
    setStartTime(undefined);
    setMeterId(value);
    setTapCount(0);
  };
  const changeBpm = (value: number) => {
    setStartTime(undefined);
    setBpm(value);
    setTapCount(0);
  };
  const changeMode = (value: string) => {
    setStartTime(undefined);
    setMode(value as RhythmMode);
    setTapCount(0);
  };
  const editAccent = (index: number, accent: Accent) => {
    setPatterns((previous) => {
      const current = previous[meterId] ?? defaultPattern(meter);
      return { ...previous, [meterId]: {
        ...current, accents: current.accents.map((stored, at) => at === index ? accent : stored),
      } };
    });
  };
  const editBridge = (index: number, joined: boolean) => {
    setPatterns((previous) => {
      const current = previous[meterId] ?? defaultPattern(meter);
      const bridges = Array.from({ length: meter.numerator - 1 }, (_, at) =>
        at === index ? joined : Boolean(current.bridges[at]));
      return { ...previous, [meterId]: { ...current, bridges } };
    });
  };
  const instrument = <div className={styles.panel}>
    <div className={styles.workbench}>
      <div className={styles.settings}>
        <TempoControl bpm={bpm} unit={meter.tempoUnit} disabled={disabled} onBpmChange={changeBpm} />
        <div className={styles.meterControls}>
          <TimeSignatureSelector value={meterId} disabled={disabled} onValueChange={changeMeter} />
          <Switch label={copy.guide} checked={metronome} variant="slide"
            disabled={disabled} onCheckedChange={setMetronome} />
        </div>
      </div>
      <RhythmSequencer meter={meter} pattern={visiblePattern} playhead={playing ? position.step : undefined}
        guidePulse={metronome ? playing && position.pulse : undefined}
        disabled={disabled} bridgeDisabled={mode === 'metronome'} onAccentChange={editAccent} onBridgeChange={editBridge} />
    </div>
    <div className={styles.deck}>
      <TransportControls playing={playing} disabled={disabled}
        onPlay={() => { setPosition({ step: 0, pulse: true }); setTapCount(0); setStartTime(performance.now()); }}
        onStop={() => setStartTime(undefined)} />
      {mode === 'practice' && <PracticePad count={tapCount} disabled={disabled}
        onTap={() => setTapCount((count) => count + 1)} />}
    </div>
  </div>;

  const Heading = withinViewport ? 'h2' : 'h1';
  return <section className={styles.root} aria-label={copy.title}>
    <header className={styles.header}>
      <Heading className={styles.title}>{copy.title}</Heading>
      <div className={styles.mode}>
        <SegmentedControl label={copy.modes} value={mode} disabled={disabled} onValueChange={changeMode}
          options={[
            { value: 'metronome', label: copy.metronome },
            { value: 'sequencer', label: copy.sequencer },
            { value: 'practice', label: copy.practice },
          ]} />
      </div>
    </header>
    {withinViewport ? instrument : <InstrumentViewport label={copy.rhythm}>{instrument}</InstrumentViewport>}
    {mode === 'practice' && timingExample && <div className={styles.result}>
      <Button label={showTiming ? copy.hideTiming : copy.showTiming} tone="dark" toggle selected={showTiming}
        disabled={disabled} onActivate={({ selected }) => setShowTiming(selected)} />
      {showTiming && <TimingComparison example={timingExample} />}
    </div>}
  </section>;
}
