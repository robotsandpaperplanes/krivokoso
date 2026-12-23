import type { ReactNode } from 'react';
import { useNotaLocale, type NotaLocale } from '../locale';
import type { WorkspaceItem } from './CoursePatterns';
import styles from './PlaygroundPatterns.module.css';

interface ToolProps {
  tool: WorkspaceItem;
  locale?: NotaLocale['language'];
}

function ToolIntroduction({ tool, locale, tile }: ToolProps & { tile?: boolean }) {
  const { language } = useNotaLocale();
  const localized = (value: WorkspaceItem['title']) =>
    typeof value === 'string' ? value : value[locale ?? language] ?? value.en;
  const Heading = tile ? 'h2' : 'h1';
  return <div className={tile ? styles.intro : 'workspace-tool-intro'}>
    <Heading className="course-title" tabIndex={tile ? undefined : -1} data-workspace-shared="title">
      {localized(tool.title)}
    </Heading>
    <p className="course-description" data-workspace-shared="description">{localized(tool.description)}</p>
  </div>;
}

// Decorative thumbnails only. A card never mounts an interactive instrument.
function InstrumentArt({ id }: { id: string }) {
  return <svg viewBox="0 0 300 180" className={styles.art} aria-hidden="true" focusable="false">
    {id === 'piano-roll' && <g transform="rotate(-8,150,90)">
      <rect x="28" y="24" width="244" height="139" rx="8" fill="var(--nota-ash-950)" />
      <rect x="28" y="19" width="244" height="139" rx="8" fill="var(--nota-ash-750)" />
      <rect x="40" y="26" width="220" height="126" rx="4" fill="var(--nota-ash-950)" />
      {[0, 1, 2, 3, 4, 5, 6].map(key => <rect key={key} x={42 + key * 31} y="28" width="30" height="120"
        rx="3" fill={key === 2 ? 'var(--nota-amber-100)' : 'var(--nota-music-white-key)'} />)}
      {[1, 2, 4, 5, 6].map(key => <g key={key} transform={`translate(${32 + key * 31},28)`}>
        <rect width="20" height="73" rx="2" fill="var(--nota-music-black-key)" />
        <rect x="2" width="16" height="66" rx="2" fill="var(--nota-ash-750)" />
      </g>)}
    </g>}
    {id === 'guitar-fretboard' && <g transform="rotate(-8,150,90)">
      <rect x="16" y="35" width="268" height="118" rx="5" fill="var(--nota-ash-950)" />
      <rect x="16" y="30" width="268" height="118" rx="5" fill="var(--nota-music-fretboard)" />
      <path d="M25 30V148" stroke="var(--ivory)" strokeWidth="9" />
      <path d="M95 30V148M161 30V148M222 30V148M279 30V148" stroke="var(--nota-ash-300)" strokeWidth="4" />
      {[0, 1, 2, 3, 4, 5].map(string => <path key={string} d={`M16 ${44 + string * 18}H284`}
        stroke="var(--nota-ivory-100)" strokeOpacity=".84" strokeWidth={1 + string * .48} />)}
      {[[62, 62], [128, 98], [192, 116]].map(([x, y]) =>
        <circle key={x} cx={x} cy={y} r="11" fill="var(--nota-amber-100)" stroke="var(--ash)" strokeWidth="3" />)}
    </g>}
    {id === 'rhythm' && <g transform="rotate(-8,150,90)">
      {[0, 1, 2, 3].map(beat => <g key={beat} transform={`translate(${30 + beat * 61},30)`}>
        {[0, 1, 2, 3].map(row => <rect key={row} y={row * 32} width="54" height="24" rx="4"
          fill={beat === [0, 2, 1, 3][row] ? 'var(--nk-display-amber)' : 'var(--nk-display-muted)'}
          opacity={beat === [0, 2, 1, 3][row] ? 1 : .35} />)}
      </g>)}
    </g>}
  </svg>;
}

type TileProps = ToolProps & ({ href: string; unavailable?: never } | { href?: never; unavailable: string });

export function PlaygroundTile({ tool, locale, href, unavailable }: TileProps) {
  const surface = { className: `workspace-tool workspace-tool--tile ${styles.tile}`, 'data-workspace-item': tool.id };
  const content = <>
    <ToolIntroduction tile tool={tool} locale={locale} />
    <InstrumentArt id={tool.id} />
    {href ? <span className={styles.arrow} aria-hidden="true">→</span>
      : <span className={styles.unavailable}>{unavailable}</span>}
  </>;
  return href ? <a {...surface} href={href}>{content}</a> : <article {...surface}>{content}</article>;
}

export function PlaygroundDetails({ tool, locale, instruments, children }: ToolProps & {
  instruments?: readonly { id: string; href: string; label: string }[];
  children: ReactNode;
}) {
  const { text } = useNotaLocale();
  return <section className={`workspace-tool workspace-tool--expanded ${styles.practice}`} data-workspace-item={tool.id}>
    {instruments ? <>
      <h1 className="course-sr-only" tabIndex={-1}>{instruments.find(item => tool.id === item.id)?.label}</h1>
      <nav className={styles.instruments} aria-label={text('Instrument')}>
        {instruments.map(({ id, label, href }) =>
          <a className={styles.instrument} key={id} href={href} aria-current={tool.id === id ? 'page' : undefined}>
            {label}
          </a>)}
      </nav>
    </> : <ToolIntroduction tool={tool} locale={locale} />}
    <div className="workspace-instrument-host">{children}</div>
  </section>;
}
