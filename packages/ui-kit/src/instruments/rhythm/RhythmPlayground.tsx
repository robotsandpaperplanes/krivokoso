import { useMemo, useRef, useState } from 'react';
import { configureMeter, createRhythmRun, defaultPattern, RHYTHM_METERS, TEMPO_MAX, TEMPO_MIN } from '@nota/core/rhythm';
import type { Accent, MeterId, RhythmMode, RhythmPattern } from '@nota/core/rhythm';
import { Button, SegmentedControl, Switch } from '../../primitives';
import { InstrumentViewport } from '../Instrument';
import { BeatGroupingSelector, PracticePad, TempoControl, TimeSignatureSelector, TransportControls } from './RhythmControls';
import { RhythmSequencer } from './RhythmSequencer';
import { TimingComparison } from './TimingComparison';
import type { TimingExample } from './rhythmModel';
import { useRhythmCopy } from './rhythmCopy';
import { useRhythmPlayback, type RhythmAudio } from './useRhythmPlayback';
import styles from './Rhythm.module.css';

const NO_BRIDGES: readonly boolean[] = [];

export interface RhythmPlaygroundProps {
  audio: RhythmAudio;
  initialMeter?: MeterId;
  initialBpm?: number;
  initialMode?: RhythmMode;
  initialGuide?: boolean;
  /** Initial edits for the initial meter. Other meters are seeded independently. */
  initialPattern?: RhythmPattern;
  /** Optional Storybook fixture before the first measured round. */
  timingExample?: TimingExample;
  showTimingInitially?: boolean;
  disabled?: boolean;
  onPlayRequested?: () => void;
  /** Supply a shared viewport around this instrument when composing a switching host. */
  withinViewport?: boolean;
}

export function RhythmPlayground({
  audio, initialMeter = '4/4', initialBpm = 96, initialMode = 'sequencer', initialGuide = true, initialPattern,
  timingExample, showTimingInitially = false, disabled = false, withinViewport = false, onPlayRequested,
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
  const [groupings, setGroupings] = useState<Partial<Record<MeterId, readonly number[]>>>({});
  const [guide, setGuide] = useState(initialGuide);
  const [showTiming, setShowTiming] = useState(showTimingInitially);
  const [started, setStarted] = useState(false);
  const runId = useRef(0);
  const revision = useRef(0);
  const playback = useRhythmPlayback(audio, disabled);
  const { status, step, attack, guidePulse, countingIn } = playback.projection;
  const groups = groupings[meterId];
  const meter = useMemo(() => configureMeter(meterId, groups), [meterId, groups]);
  const editedPattern = patterns[meterId];
  const pattern = useMemo(() => editedPattern ?? defaultPattern(meter), [meter, editedPattern]);
  const visiblePattern = useMemo(() => mode === 'metronome' ? { ...pattern, bridges: NO_BRIDGES } : pattern, [pattern, mode]);
  const sample = timingExample && !started ? { ...timingExample, provenance: 'fixture' as const } : undefined;
  const comparison = playback.result ?? sample;
  const guideLabel = mode === 'metronome' ? copy.pulseLamp : copy.guide;

  function edit() {
    playback.stop(false);
    revision.current++;
  }

  function changeMeter(value: MeterId) {
    if (disabled || value === meterId) return;
    edit();
    setMeterId(value);
  }

  function changeGroups(value: readonly number[]) {
    if (disabled || value.join('+') === meter.groups.join('+')) return;
    edit();
    setGroupings(previous => ({ ...previous, [meterId]: value }));
  }

  function changeBpm(value: number) {
    if (disabled || value === bpm) return;
    edit();
    setBpm(value);
  }

  function changeMode(value: string) {
    if (disabled || value === mode) return;
    edit();
    setMode(value as RhythmMode);
  }

  function editAccent(index: number, accent: Accent) {
    if (disabled || accent === pattern.accents[index]) return;
    edit();
    setPatterns(previous => {
      const current = previous[meterId] ?? pattern;
      return { ...previous, [meterId]: {
        ...current, accents: current.accents.map((stored, at) => at === index ? accent : stored),
      } };
    });
  }

  function editBridge(index: number, joined: boolean) {
    if (disabled || joined === pattern.bridges[index]) return;
    edit();
    setPatterns(previous => {
      const current = previous[meterId] ?? pattern;
      return { ...previous, [meterId]: {
        ...current, bridges: current.bridges.map((stored, at) => at === index ? joined : stored),
      } };
    });
  }

  function play() {
    if (disabled) return;
    setStarted(true);
    setShowTiming(true);
    playback.start(createRhythmRun({
      id: ++runId.current, patternRevision: revision.current, meterId, bpm, mode, guide, pattern, groups,
      countInBars: mode === 'practice' ? 1 : 0,
    }));
    onPlayRequested?.();
  }

  const instrument = <div className={styles.panel}>
    <div className={styles.workbench}>
      <div className={styles.settings}>
        <TempoControl bpm={bpm} unit={meter.tempoUnit} disabled={disabled} onBpmChange={changeBpm} />
        <div className={styles.meterControls}>
          <TimeSignatureSelector value={meterId} disabled={disabled} onValueChange={changeMeter} />
          <BeatGroupingSelector meter={meterId} groups={meter.groups} disabled={disabled} onGroupsChange={changeGroups} />
          <Switch label={guideLabel} checked={guide} variant="slide" disabled={disabled} onCheckedChange={value => {
            if (disabled || value === guide) return;
            edit();
            setGuide(value);
          }} />
        </div>
      </div>
      <RhythmSequencer meter={meter} pattern={visiblePattern} playhead={step} attack={attack}
        guidePulse={guide || countingIn ? guidePulse : undefined} guideLabel={guideLabel}
        disabled={disabled} bridgeDisabled={mode === 'metronome'} onAccentChange={editAccent} onBridgeChange={editBridge} />
    </div>
    <div className={styles.deck}>
      <TransportControls status={status} countingIn={countingIn} disabled={disabled} onPlay={play}
        onStop={() => playback.stop(true)} />
      {mode === 'practice' && <PracticePad count={playback.tapCount} disabled={disabled} onTap={playback.tap} />}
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
    {mode === 'practice' && comparison && <div className={styles.result}>
      <Button label={comparison.provenance === 'fixture'
        ? (showTiming ? copy.hideTiming : copy.showTiming)
        : (showTiming ? copy.hideComparison : copy.showComparison)} tone="dark" toggle selected={showTiming}
        disabled={disabled} onActivate={({ selected }) => setShowTiming(selected)} />
      {showTiming && <TimingComparison result={comparison} />}
    </div>}
  </section>;
}
