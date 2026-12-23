import { useId, useRef, useState } from 'react';
import type { RhythmStatus } from '@nota/platform/audio';
import type { TapSource } from '@nota/core/rhythm-assessment';
import { Button, RotaryKnob, Select, SteppedFader } from '../../primitives';
import { useInteractionSound } from '../../sound';
import { groupingOptions, METER_IDS, TEMPO_MAX, TEMPO_MIN } from '@nota/core/rhythm';
import type { Accent, MeterId, TempoUnit } from '@nota/core/rhythm';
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

export function BeatGroupingSelector({ meter, groups, onGroupsChange, disabled }: EnabledControl & {
  meter: MeterId;
  groups: readonly number[];
  onGroupsChange: (groups: readonly number[]) => void;
}) {
  const copy = useRhythmCopy();
  const options = groupingOptions(meter);
  if (options.length < 2) return null;
  return <Select label={copy.grouping} value={groups.join('+')} disabled={disabled}
    options={options.map(value => ({ value: value.join('+'), label: value.join(' + ') }))}
    onValueChange={(selected) => {
      const next = options.find(option => option.join('+') === selected);
      if (next) onGroupsChange(next);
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

export function TransportControls({ status, countingIn, onPlay, onStop, disabled }: EnabledControl & {
  status: RhythmStatus;
  countingIn?: boolean;
  onPlay: () => void;
  onStop: () => void;
}) {
  const copy = useRhythmCopy();
  return <div className={styles.transport} role="group" aria-label={copy.transport}>
    <Button label={copy.play} tone="ivory" disabled={disabled} onActivate={onPlay} />
    <Button label={copy.stop} icon="stop" tone="dark" disabled={disabled} onActivate={onStop} />
    <span className={styles.transportState} data-playing={status === 'playing'} data-rhythm-status={status} role="status">
      <span aria-hidden="true" />{countingIn ? copy.countIn : copy[status]}
    </span>
  </div>;
}

export interface PracticeInput {
  timestampMs: number;
  source: TapSource;
}

export function PracticePad({ count, onTap, disabled }: EnabledControl & {
  count: number;
  onTap: (input: PracticeInput) => void;
}) {
  const copy = useRhythmCopy();
  const sound = useInteractionSound();
  const hint = useId();
  const [keyHeld, setKeyHeld] = useState(false);
  const strike = useRef<{ id: number; timestamp: number } | undefined>(undefined);
  function tap(timestamp: number, source: TapSource) {
    sound.play('press');
    onTap({ timestampMs: timestamp > performance.timeOrigin ? timestamp - performance.timeOrigin : timestamp, source });
  }
  return <div className={styles.practice}>
    <button type="button" className={styles.pad} aria-label={`${copy.pad} · ${copy.tap}`} aria-describedby={hint}
      disabled={disabled} data-key-held={keyHeld && !disabled}
      onPointerDown={(event) => {
        if (event.button === 0 && event.isPrimary && !disabled) {
          strike.current = { id: event.pointerId, timestamp: event.timeStamp };
        }
      }}
      onPointerUp={(event) => {
        const pending = strike.current;
        if (!pending || pending.id !== event.pointerId) return;
        strike.current = undefined;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (!disabled && event.clientX >= bounds.left && event.clientX <= bounds.right &&
            event.clientY >= bounds.top && event.clientY <= bounds.bottom) tap(pending.timestamp, 'pointer');
      }}
      onPointerCancel={() => { strike.current = undefined; }}
      onPointerLeave={() => { strike.current = undefined; }}
      onKeyDown={(event) => {
        if ((event.key !== ' ' && event.key !== 'Enter') || event.altKey || event.ctrlKey || event.metaKey) return;
        event.preventDefault();
        if (!event.repeat && !disabled) {
          setKeyHeld(true);
          tap(event.timeStamp, 'keyboard');
        }
      }}
      onKeyUp={(event) => {
        if (event.key === ' ' || event.key === 'Enter') {
          event.preventDefault();
          setKeyHeld(false);
        }
      }}
      onBlur={() => { strike.current = undefined; setKeyHeld(false); }}
      onClick={(event) => {
        // Assistive technology may activate a button without a pointer or a key event.
        if (!disabled && event.detail === 0 && !(event.nativeEvent as PointerEvent).pointerType) {
          tap(event.timeStamp, 'keyboard');
        }
      }}>
      <span aria-hidden="true" className={styles.padMark}>●</span>
      {copy.tap}
    </button>
    <div className={styles.practiceCopy}>
      <span id={hint}>{copy.padHelp}</span>
      <output aria-live="off">{copy.taps(count)}</output>
    </div>
  </div>;
}
