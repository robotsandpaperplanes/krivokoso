import { useState } from 'react';
import { patternNotes } from '@nota/core/patterns';
import type { AudioService } from '@nota/platform/audio';
import type { Preferences } from '@nota/platform/learner';
import { GuitarFretboard, InstrumentViewport, PianoRoll } from '@nota/ui-kit/instruments';
import { useNotaLocale } from '@nota/ui-kit/locale';
import { PlaygroundDetails, PlaygroundTile } from '@nota/ui-kit/patterns';
import { Button, RotaryKnob, SegmentedControl, Switch } from '@nota/ui-kit/primitives';
import styles from './playground.module.css';

export const playgroundUrl = '/student/playground';
const tools = [
  {
    id: 'piano-roll',
    title: { en: 'Piano Roll', ru: 'Пианоролл', es: 'Teclado de piano' },
    description: {
      en: 'Play the keys and hear how notes, intervals, and chords fit together.',
      ru: 'Играйте на клавишах и слушайте, как звучат ноты, интервалы и аккорды.',
      es: 'Toca las teclas y escucha cómo se combinan las notas, los intervalos y los acordes.',
    },
  },
  {
    id: 'guitar-fretboard',
    title: { en: 'Guitar Fretboard', ru: 'Гриф гитары', es: 'Diapasón de guitarra' },
    description: {
      en: 'Play across six strings and see where scales and chord tones fall.',
      ru: 'Играйте на шести струнах и находите ноты гамм и аккордов на грифе.',
      es: 'Toca las seis cuerdas y localiza las notas de las escalas y los acordes.',
    },
  },
  {
    id: 'rhythm',
    title: { en: 'Rhythm', ru: 'Ритм', es: 'Ritmo' },
    description: {
      en: 'Explore pulse, tempo, and rhythmic patterns.',
      ru: 'Изучение пульса, темпа и ритмических рисунков.',
      es: 'Explora el pulso, el tempo y los patrones rítmicos.',
    },
  },
];

const copy = {
  en: {
    title: 'Playground', back: 'Back to Playground', missing: 'Instrument not found.',
    structure: 'Musical structure', free: 'Free play', scale: 'Scale', chord: 'Chord', interval: 'Interval',
    root: 'Root note', scaleType: 'Scale type', chordType: 'Chord type', major: 'Major', minor: 'Minor',
    naturalMinor: 'Natural minor', diminished: 'Diminished', augmented: 'Augmented',
    listen: 'Listen', reset: 'Reset',
    unavailable: 'In development', rhythmStatus: 'Rhythm tools are in development.',
    rhythmPlans: 'Planned tools include a metronome, beat subdivisions, and percussion pads.',
  },
  ru: {
    title: 'Практика', back: 'Назад · Практика', missing: 'Инструмент не найден.',
    structure: 'Музыкальная структура', free: 'Свободно', scale: 'Гамма', chord: 'Аккорд', interval: 'Интервал',
    root: 'Основной тон', scaleType: 'Вид гаммы', chordType: 'Вид аккорда', major: 'Мажор', minor: 'Минор',
    naturalMinor: 'Натуральный минор', diminished: 'Уменьш.', augmented: 'Увелич.',
    listen: 'Слушать', reset: 'Сбросить',
    unavailable: 'В разработке', rhythmStatus: 'Инструменты для работы с ритмом в разработке.',
    rhythmPlans: 'Планируем добавить метроном, деление долей и ударные пэды.',
  },
  es: {
    title: 'Exploración', back: 'Volver a Exploración', missing: 'Instrumento no encontrado.',
    structure: 'Estructura musical', free: 'Libre', scale: 'Escala', chord: 'Acorde', interval: 'Intervalo',
    root: 'Nota fundamental', scaleType: 'Tipo de escala', chordType: 'Tipo de acorde', major: 'Mayor', minor: 'Menor',
    naturalMinor: 'Menor natural', diminished: 'Disminuido', augmented: 'Aumentado',
    listen: 'Escuchar', reset: 'Restablecer',
    unavailable: 'En desarrollo', rhythmStatus: 'Las herramientas de ritmo están en desarrollo.',
    rhythmPlans: 'Se prevén un metrónomo, subdivisiones del pulso y pads de percusión.',
  },
};

interface PlaygroundProps {
  id?: string;
  audio: AudioService;
  preferences: Preferences;
  onLabelsChange: (labels: boolean) => void;
}

export function playgroundBackLabel(language: Preferences['language']) { return copy[language].back; }

export function playgroundTitle(id: string | undefined, language: Preferences['language']) {
  return tools.find(tool => tool.id === id)?.title[language] ?? copy[language].title;
}

export function Playground({ id, audio, preferences, onLabelsChange }: PlaygroundProps) {
  const language = preferences.language;
  const labels = copy[language];
  const tool = tools.find(item => item.id === id);
  const instruments = tools.filter(item => item.id !== 'rhythm').map(item => ({
    id: item.id, href: playgroundUrl + '/' + item.id, label: item.title[language],
  }));
  if (!tool) return <>
    <h1 className="workspace-heading" tabIndex={-1}>{labels.title}</h1>
    {id && <p role="status">{labels.missing}</p>}
    <div className="workspace-catalog"><div className="workspace-grid workspace-grid--playground">
      {tools.map(item => item.id === 'rhythm'
        ? <PlaygroundTile key={item.id} tool={item} unavailable={labels.unavailable} />
        : <PlaygroundTile key={item.id} tool={item} href={playgroundUrl + '/' + item.id} />)}
    </div></div>
  </>;

  // Keep the instrument host mounted across history changes so the selected
  // pattern and the focused link survive while the outgoing voices release.
  const rhythm = tool.id === 'rhythm';
  return <PlaygroundDetails tool={tool} instruments={rhythm ? undefined : instruments}>
    {rhythm ? <div className={styles.rhythm}>
      <h2 className={styles.heading}>{labels.rhythmStatus}</h2>
      <p className={styles.plans}>{labels.rhythmPlans}</p>
    </div> : <FreeInstrument piano={tool.id === 'piano-roll'} title={tool.title[language]}
      audio={audio} preferences={preferences} onLabelsChange={onLabelsChange} />}
  </PlaygroundDetails>;
}

const defaults = { mode: 'free', root: 0, scale: 'major', chord: 'major', interval: 7 };

function FreeInstrument({ piano, title, audio, preferences, onLabelsChange }:
  Omit<PlaygroundProps, 'id'> & { piano: boolean; title: string }) {
  const labels = copy[preferences.language];
  const locale = useNotaLocale();
  const [selection, setSelection] = useState(defaults);
  const { mode, root, scale, chord, interval } = selection;
  const Instrument = piano ? PianoRoll : GuitarFretboard;
  const baseNote = piano ? 60 : 48;
  const notes = patternNotes(baseNote + root, selection);
  const names = notes.map(midi => locale.note(midi)).join(' · ');
  const options = (...values: (keyof typeof labels)[]) => values.map(value => ({ value, label: labels[value] }));

  function update(patch: Partial<typeof defaults>) {
    audio.stopPreview();
    setSelection(previous => ({ ...previous, ...patch }));
  }

  function listen() {
    const timbre = piano ? 'piano' : 'guitar';
    if (mode === 'chord') audio.play({ notes, timbre, pattern: 'together', durationMs: 850 });
    else audio.play({ notes, timbre, pattern: 'sequence', durationMs: 330, spacingMs: 380 });
  }

  function reset() {
    audio.stop();
    setSelection(defaults);
    onLabelsChange(true);
  }

  return <>
    <div className={styles.panel} role="group" aria-label={locale.text('Instrument controls')}>
      <div className={styles.toolbar}>
        <div className={styles.mode}>
          <SegmentedControl label={labels.structure} options={options('free', 'scale', 'chord', 'interval')}
            value={mode} onValueChange={mode => update({ mode })} />
        </div>
        <Switch label={locale.text('Note labels')} checked={preferences.labels ?? true} onCheckedChange={onLabelsChange} />
        <Button label={labels.reset} icon="reset" tone="dark" onActivate={reset} />
      </div>
      {mode !== 'free' && <div className={styles.pattern}>
        <div className={styles.dial}>
          <span aria-hidden="true">{labels.root}</span>
          <RotaryKnob label={labels.root} min={0} max={11} positions={12} format="note" baseNote={baseNote}
            value={root} onValueInput={({ value }) => update({ root: value })} />
        </div>
        {mode === 'interval' && <div className={styles.dial}>
          <span aria-hidden="true">{labels.interval}</span>
          <RotaryKnob label={labels.interval} min={0} max={12} positions={13} unit=""
            value={interval} onValueInput={({ value }) => update({ interval: value })} />
        </div>}
        <div className={styles.details}>
          {mode === 'scale' && <SegmentedControl label={labels.scaleType} options={options('major', 'naturalMinor')}
            value={scale} onValueChange={scale => update({ scale })} />}
          {mode === 'chord' && <div className={styles.quality}>
            <SegmentedControl label={labels.chordType} options={options('major', 'minor', 'diminished', 'augmented')}
              value={chord} onValueChange={chord => update({ chord })} />
          </div>}
          <p role="status" className={styles.summary}>{mode === 'interval' ? locale.interval(interval) + ' · ' : ''}{names}</p>
          <Button label={labels.listen} icon="play" tone="amber" onActivate={listen} />
        </div>
      </div>}
    </div>
    <div className={styles.stage}>
      <InstrumentViewport label={title}>
        <Instrument labels={preferences.labels ?? true} highlightedPitches={notes} matchPitchClass={mode !== 'interval'}
          onNoteOn={audio.noteOn} onNoteOff={({ voiceId }) => audio.noteOff(voiceId)} />
      </InstrumentViewport>
    </div>
  </>;
}
