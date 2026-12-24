import { useId } from 'react';
import { useNotaLocale } from '../../locale';
import { useRhythmCopy } from './rhythmCopy';
import type { TimingResult } from './rhythmModel';
import styles from './Rhythm.module.css';

export function TimingComparison({ result }: { result: TimingResult }) {
  const copy = useRhythmCopy();
  const { language } = useNotaLocale();
  const label = useId();
  const formatOffset = new Intl.NumberFormat(language, { signDisplay: 'exceptZero', maximumFractionDigits: 0 });
  const measured = result.provenance === 'measured';
  const formatTime = new Intl.NumberFormat(language, { maximumFractionDigits: 1 });
  const lead = measured ? result.windowMs : 0;
  const point = (ms: number) => `${4 + 92 * Math.max(0, Math.min(1, (ms + lead) / (result.durationMs + lead)))}%`;
  const outcomes = result.matches.map(({ expectedMs, tapMs }) => {
    const delta = tapMs === null ? null : Math.round(tapMs - expectedMs);
    const kind = delta === null ? 'missed' : delta === 0 ? 'onTime' : delta < 0 ? 'early' : 'late';
    return { expectedMs, tapMs, delta, kind } as const;
  });
  const extras = result.extraTapsMs.map((tapMs) => ({ expectedMs: null, tapMs, delta: null, kind: 'extra' } as const));
  const markers = { early: '‹', late: '›', onTime: '•', extra: '+', missed: '' };
  return <section className={styles.timing} aria-labelledby={label} data-timing-provenance={result.provenance}>
    <div className={styles.timingHead}>
      <div>
        <h2 id={label}>{measured ? copy.comparison : copy.timing}</h2>
        <span>{measured ? `${copy.measured} · ${copy.window(formatTime.format(result.windowMs))}` : copy.demo}</span>
      </div>
      <span className={styles.fixtureMeter}>{result.meter} · {result.bpm} BPM</span>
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
    {outcomes.length === 0 && extras.length === 0 && <p>{copy.emptyResult}</p>}
    {(outcomes.length > 0 || extras.length > 0) && <ol className={styles.outcomes}>
      {[...outcomes, ...extras].map(({ delta, kind, expectedMs, tapMs }, index) => (
        <li key={index} data-outcome={kind}>
          <span>{copy[kind]}</span>{delta === null ? null : <b>{formatOffset.format(delta)} ms</b>}
          <span className={styles.srOnly}>
            {expectedMs === null ? '' : `${copy.expected} ${formatTime.format(expectedMs)} ms. `}
            {tapMs === null ? '' : `${copy.actual} ${formatTime.format(tapMs)} ms.`}
          </span>
        </li>
      ))}
    </ol>}
  </section>;
}
