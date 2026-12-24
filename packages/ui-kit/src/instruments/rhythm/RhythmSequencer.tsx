import { memo, useId, useMemo } from 'react';
import type { CSSProperties } from 'react';
import { AccentFader, StepGroupingConnector } from './RhythmControls';
import { groupStarts, rhythmSegments, spellRhythm } from '@nota/core/rhythm';
import type { Accent, Duration, Meter, NotationMark, RhythmPattern } from '@nota/core/rhythm';
import { useRhythmCopy } from './rhythmCopy';
import styles from './Rhythm.module.css';

const GLYPHS: Record<Duration, { note: string; rest: string; dotted?: true }> = {
  eighth: { note: '𝅘𝅥𝅮', rest: '𝄾' },
  quarter: { note: '𝅘𝅥', rest: '𝄽' },
  dottedQuarter: { note: '𝅘𝅥', rest: '𝄽', dotted: true },
  half: { note: '𝅗𝅥', rest: '𝄼' },
  dottedHalf: { note: '𝅗𝅥', rest: '𝄼', dotted: true },
  whole: { note: '𝅝', rest: '𝄻' },
  measure: { note: '𝅝', rest: '𝄻' },
};

export const RhythmicNotationPreview = memo(function RhythmicNotationPreview({ marks, units }: {
  marks: readonly NotationMark[];
  /** Count of grid units across the measure. */
  units: number;
}) {
  const copy = useRhythmCopy();
  const notation = useId();
  return <figure className={styles.notation} aria-labelledby={notation}>
    <figcaption className={styles.label} id={notation}>{copy.notation}</figcaption>
    <div className={styles.stave} style={{ '--rhythm-units': units } as CSSProperties}>
      {marks.map(({ start, length, duration, rest, tiedToNext }, index) => {
        const glyph = GLYPHS[duration];
        const tieReach = tiedToNext ? 50 * (marks[index + 1]?.length ?? 0) / length : 0;
        const description = [copy[duration], rest ? copy.rest : copy.note, tiedToNext && copy.tied]
          .filter(Boolean).join(' · ');
        return <span className={styles.glyphCell} style={{
          gridColumn: `${start + 1} / span ${length}`, '--rhythm-tie-reach': `${tieReach}%`,
        } as CSSProperties}
          data-tie={tiedToNext} data-rest={rest} data-duration={duration} data-units={length} key={start}>
          <span className={styles.srOnly}>{description}</span>
          <span className={styles.noteGlyph} aria-hidden="true">
            {rest ? glyph.rest : glyph.note}{glyph.dotted && <span className={styles.dot}>·</span>}
          </span>
        </span>;
      })}
    </div>
  </figure>;
});

export function RhythmStep({ step, accent, continuation, playhead, attack, disabled, onAccentChange }: {
  step: number;
  accent: Accent;
  continuation?: boolean;
  playhead?: boolean;
  attack?: boolean;
  disabled?: boolean;
  onAccentChange: (value: Accent) => void;
}) {
  const copy = useRhythmCopy();
  return <div className={styles.step} data-rhythm-step={step} data-continuation={continuation}
    data-playhead={playhead} data-attack={attack}>
    <span className={styles.stepIndicator} aria-hidden="true" />
    <span className={styles.stepNumber}>
      <span className={styles.srOnly}>{copy.step} </span>{String(step).padStart(2, '0')}
    </span>
    <AccentFader step={step} accent={accent} continuation={continuation} disabled={disabled} onAccentChange={onAccentChange} />
    <span className={styles.stepValue}>
      {continuation && <span className={styles.continuationMark} aria-hidden="true" />}
      {continuation && <span className={styles.srOnly}>{copy.continuation} </span>}
      {copy.accents[accent]}
    </span>
  </div>;
}

export interface RhythmSequencerProps {
  meter: Meter;
  pattern: RhythmPattern;
  /** Zero-based visual cursor supplied by the host. */
  playhead?: number;
  /** Audible pattern attack at the transport cursor. */
  attack?: boolean;
  guidePulse?: boolean;
  guideLabel?: string;
  disabled?: boolean;
  bridgeDisabled?: boolean;
  onAccentChange: (index: number, accent: Accent) => void;
  onBridgeChange: (index: number, joined: boolean) => void;
}

export function RhythmSequencer({
  meter, pattern, playhead, attack, guidePulse, guideLabel, disabled, bridgeDisabled, onAccentChange, onBridgeChange,
}: RhythmSequencerProps) {
  const copy = useRhythmCopy();
  const id = useId();
  const marks = useMemo(() => spellRhythm(meter, rhythmSegments(meter, pattern)), [meter, pattern]);
  const starts = useMemo(() => groupStarts(meter), [meter]);
  const grouping = meter.groups.some((size) => size > 1);
  const unit = meter.denominator === 4 ? copy.quarter : copy.eighth;
  return <div className={styles.sequence}>
    <div className={styles.measureHeading}>
      <h2 id={id}>{copy.measureHeading}</h2>
      <span>{unit} × {meter.numerator}</span>
    </div>
    <div className={styles.rail} role="region" aria-labelledby={id} tabIndex={0}>
      <div className={styles.railContent} style={{ '--rhythm-units': meter.numerator } as CSSProperties}>
        {grouping && <div className={styles.groups}>
          {starts.map((start, index) => (
            <span className={styles.group} key={start} style={{ gridColumn: `${start + 1} / span ${meter.groups[index]}` }}>
              <span className={styles.srOnly}>{copy.group} {index + 1} · </span>
              {meter.groups[index]}
            </span>
          ))}
        </div>}
        <div className={styles.steps}>
          {Array.from({ length: meter.numerator }, (_, index) => (
            <div className={styles.stepSlot} key={index} data-group-start={grouping && starts.includes(index)}>
              <RhythmStep step={index + 1} accent={pattern.accents[index] ?? 0}
                continuation={Boolean(pattern.bridges[index - 1])}
                playhead={index === playhead}
                attack={index === playhead && Boolean(attack)}
                disabled={disabled} onAccentChange={(accent) => onAccentChange(index, accent)} />
              <div className={styles.bridgeSlot}>
                {index < meter.numerator - 1 && <StepGroupingConnector step={index + 1}
                  joined={Boolean(pattern.bridges[index])} disabled={disabled || bridgeDisabled}
                  onJoinedChange={(joined) => onBridgeChange(index, joined)} />}
              </div>
            </div>
          ))}
        </div>
        <RhythmicNotationPreview marks={marks} units={meter.numerator} />
      </div>
    </div>
    <div className={styles.sequenceFoot}>
      <span className={styles.legend}>{copy.accents.map((label, accent) => (
        <span key={label}><b>{accent}</b> {label}</span>
      ))}</span>
      {guidePulse !== undefined && <span className={styles.guide} data-pulse={guidePulse}>
        <i aria-hidden="true" />{guideLabel ?? copy.guide}
      </span>}
    </div>
  </div>;
}
