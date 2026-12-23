import { useId } from 'react';
import { useNotaLocale } from '../../locale';
import { useRhythmCopy } from './rhythmCopy';
import type { TimingExample } from './rhythmModel';
import styles from './Rhythm.module.css';

export function TimingComparison({ example }: { example: TimingExample }) {
  const copy = useRhythmCopy();
  const { language } = useNotaLocale();
  const label = useId();
  const formatOffset = new Intl.NumberFormat(language, { signDisplay: 'exceptZero', maximumFractionDigits: 0 });
  const point = (ms: number) => `${4 + 92 * Math.max(0, Math.min(1, ms / example.durationMs))}%`;
  const outcomes = example.matches.map(({ expectedMs, tapMs }) => {
    const delta = tapMs === null ? null : tapMs - expectedMs;
    const kind = delta === null ? 'missed' : delta === 0 ? 'onTime' : delta < 0 ? 'early' : 'late';
    return { expectedMs, tapMs, delta, kind } as const;
  });
  const extras = example.extraTapsMs.map((tapMs) => ({ expectedMs: null, tapMs, delta: null, kind: 'extra' } as const));
  const markers = { early: '‹', late: '›', onTime: '•', extra: '+', missed: '' };
  return <section className={styles.timing} aria-labelledby={label}>
    <div className={styles.timingHead}>
      <div>
        <h2 id={label}>{copy.timing}</h2>
        <span>{copy.demo}</span>
      </div>
      <span className={styles.fixtureMeter}>{example.meter} · {example.bpm} BPM</span>
    </div>
    <div className={styles.comparison} aria-hidden="true">
      <span>{copy.expected}</span>
      <div className={styles.lane}>
        {outcomes.map(({ expectedMs, kind }) => (
          <span key={expectedMs} className={styles.targetTick} data-outcome={kind} style={{ left: point(expectedMs) }}>
            {kind === 'missed' && '×'}
          </span>
        ))}
      </div>
      <span>{copy.actual}</span>
      <div className={styles.lane}>
        {[...outcomes, ...extras].map(({ tapMs, kind }, index) => tapMs !== null && (
          <span key={index} className={styles.tapTick} data-outcome={kind} style={{ left: point(tapMs) }}>
            {markers[kind]}
          </span>
        ))}
      </div>
    </div>
    <ol className={styles.outcomes}>
      {[...outcomes, ...extras].map(({ delta, kind, expectedMs, tapMs }, index) => (
        <li key={index} data-outcome={kind}>
          <span>{copy[kind]}</span>{delta === null ? null : <b>{formatOffset.format(delta)} ms</b>}
          <span className={styles.srOnly}>
            {expectedMs === null ? '' : `${copy.expected} ${expectedMs} ms. `}
            {tapMs === null ? '' : `${copy.actual} ${tapMs} ms.`}
          </span>
        </li>
      ))}
    </ol>
  </section>;
}
