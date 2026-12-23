import { useId } from 'react';
import { Button, RotaryKnob, Select, SteppedFader } from '../../primitives';
import { useInteractionSound } from '../../sound';
import { METER_IDS, TEMPO_MAX, TEMPO_MIN } from './rhythmModel';
import type { Accent, MeterId, TempoUnit } from './rhythmModel';
import { useRhythmCopy } from './rhythmCopy';
import styles from './Rhythm.module.css';

interface EnabledControl { disabled?: boolean }

const METER_OPTIONS = METER_IDS.map((value) => ({ value, label: value }));

export function TimeSignatureSelector({ value, onValueChange, disabled }: EnabledControl & {
  value: MeterId;
  onValueChange: (meter: MeterId) => void;
}) {
  const copy = useRhythmCopy();
  return <Select label={copy.meter} value={value} options={METER_OPTIONS} disabled={disabled}
    onValueChange={(meter) => {
      const next = METER_IDS.find((id) => id === meter);
      if (next) onValueChange(next);
    }} />;
}

export function TempoControl({ bpm, unit, onBpmChange, disabled }: EnabledControl & {
  bpm: number;
  unit: TempoUnit;
  onBpmChange: (bpm: number) => void;
}) {
  const copy = useRhythmCopy();
  const symbol = unit === 'eighth' ? '𝅘𝅥𝅮' : '𝅘𝅥';
  return (
    <div className={styles.tempo}>
      <span className={styles.label}>{copy.tempo}</span>
      <RotaryKnob label={`${copy.tempo} · ${copy[unit]}`} value={bpm} min={TEMPO_MIN} max={TEMPO_MAX} step={1}
        unit=" BPM" readout="large" detentInterval={4} disabled={disabled}
        onValueInput={({ value }) => onBpmChange(value)} />
      <span className={styles.pulse}>
        <span className={styles.pulseGlyph} aria-hidden="true">{symbol}{unit === 'dottedQuarter' && '·'}</span>
        {copy[unit]}
      </span>
    </div>
  );
}

export function AccentFader({ step, accent, continuation, onAccentChange, disabled }: EnabledControl & {
  step: number;
  accent: Accent;
  continuation?: boolean;
  onAccentChange: (accent: Accent) => void;
}) {
  const copy = useRhythmCopy();
  const label = `${copy.accentFor} ${step}${continuation ? ' · ' + copy.continuation : ''}`;
  return <SteppedFader variant="accent" label={label} value={accent}
    positionLabels={copy.accents} disabled={disabled}
    onValueInput={({ value }) => onAccentChange(value as Accent)} />;
}

export function StepGroupingConnector({ step, joined, disabled, onJoinedChange }: EnabledControl & {
  /** One-based index of the unit to the left of the bridge. */
  step: number;
  joined: boolean;
  onJoinedChange: (joined: boolean) => void;
}) {
  const copy = useRhythmCopy();
  const sound = useInteractionSound();
  return <button type="button" className={styles.bridge} aria-label={copy.join(step, step + 1)}
    aria-pressed={joined} disabled={disabled} onClick={() => {
      sound.play('switch');
      onJoinedChange(!joined);
    }}><span aria-hidden="true" /></button>;
}

export function TransportControls({ playing, onPlay, onStop, disabled }: EnabledControl & {
  playing: boolean;
  onPlay: () => void;
  onStop: () => void;
}) {
  const copy = useRhythmCopy();
  return <div className={styles.transport} role="group" aria-label={copy.transport}>
    <Button label={copy.play} tone="ivory" disabled={disabled} onActivate={onPlay} />
    <Button label={copy.stop} icon="stop" tone="dark" disabled={disabled} onActivate={onStop} />
    <span className={styles.transportState} data-playing={playing} role="status">
      <span aria-hidden="true" />{copy.visual} · {playing ? copy.playing : copy.stopped}
    </span>
  </div>;
}

export function PracticePad({ count, onTap, disabled }: EnabledControl & {
  count: number;
  onTap: () => void;
}) {
  const copy = useRhythmCopy();
  const sound = useInteractionSound();
  const hint = useId();
  return <div className={styles.practice}>
    <button type="button" className={styles.pad} aria-label={`${copy.pad} · ${copy.tap}`} aria-describedby={hint}
      disabled={disabled} onKeyDown={(event) => {
        if ((event.key === ' ' || event.key === 'Enter') && event.repeat) event.preventDefault();
      }}
      onClick={() => {
        sound.play('press');
        onTap();
      }}>
      <span aria-hidden="true" className={styles.padMark}>●</span>
      {copy.tap}
    </button>
    <div className={styles.practiceCopy}>
      <span id={hint}>{copy.padHelp}</span>
      <output>{copy.taps(count)}</output>
    </div>
  </div>;
}
