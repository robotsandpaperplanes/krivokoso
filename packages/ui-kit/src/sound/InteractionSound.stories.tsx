import { useLayoutEffect, useRef, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { useNotaLocale } from '../locale';
import { InstrumentViewport, PianoRoll } from '../instruments/Instrument';
import { Button, RotaryKnob, SegmentedControl, SteppedFader, Switch } from '../primitives/index';
import { InteractionSoundProvider, useInteractionSound } from './InteractionSound';
import styles from './InteractionSoundStories.module.css';

const english = {
  source: 'Prototype controls',
  canonical: 'Canonical controls',
  enable: 'Enable sound',
  disable: 'Disable sound',
  mute: 'Mute',
  feedback: 'Interface feedback',
  volume: 'Volume',
  action: 'Action',
  labels: 'Note labels',
  instrument: 'Instrument',
  piano: 'Piano',
  guitar: 'Guitar',
  tone: 'Tone',
  level: 'Level',
  keyboard: 'Piano keyboard',
  instructions: 'Prototype controls preserve the archived Workshop sound mapping. Enable sound to compare. Both columns and piano share volume and mute.',
};
const russian: typeof english = {
  source: 'Управление в прототипе',
  canonical: 'Управление в библиотеке',
  enable: 'Включить звук',
  disable: 'Выключить звук',
  mute: 'Без звука',
  feedback: 'Звуки интерфейса',
  volume: 'Громкость',
  action: 'Действие',
  labels: 'Названия нот',
  instrument: 'Инструмент',
  piano: 'Фортепиано',
  guitar: 'Гитара',
  tone: 'Тембр',
  level: 'Уровень',
  keyboard: 'Клавиатура фортепиано',
  instructions: 'В левой колонке сохранена архивная схема звуков прототипа. Включите звук для сравнения. Громкость и отключение звука действуют и на клавиатуру.',
};

const options = (copy: typeof english) => [
  { value: 'piano', label: copy.piano },
  { value: 'guitar', label: copy.guitar },
];

function createControl(tag: string, attributes: Record<string, string>) {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  return element;
}

// Archival test evidence: the Workshop event-to-cue mapping runs on the
// very same custom elements and audio service as the React column.
function PrototypeControls({ copy }: { copy: typeof english }) {
  const locale = useNotaLocale();
  const container = useRef<HTMLDivElement>(null);
  const { play } = useInteractionSound();
  const cue = useRef(play);
  useLayoutEffect(() => { cue.current = play; }, [play]);
  useLayoutEffect(() => {
    const host = container.current;
    if (!host) return;
    const button = createControl('nota-button', { label: copy.action });
    const toggle = createControl('nota-toggle', { label: copy.labels, checked: '' });
    const segments = createControl('nota-segments', { label: copy.instrument, value: 'piano', options: JSON.stringify(options(copy)) });
    const knob = createControl('nota-knob', { label: copy.tone, value: '60' });
    const fader = createControl('nota-fader', { label: copy.level, value: '65', step: '1' });
    for (const node of [button, toggle, segments, knob, fader]) {
      Object.assign(node, { notaLocale: locale });
    }
    const ranges = document.createElement('div');
    ranges.className = styles.ranges;
    ranges.append(knob, fader);
    host.replaceChildren(button, toggle, segments, ranges);

    const events = new AbortController();
    const settings = { signal: events.signal };
    let toneBucket = -1;
    button.addEventListener('activate', () => cue.current('press'), settings);
    toggle.addEventListener('change', () => cue.current('switch'), settings);
    segments.addEventListener('change', () => cue.current('switch'), settings);
    knob.addEventListener('input', (event) => {
      const bucket = Math.floor((event as CustomEvent<{ value: number }>).detail.value / 4);
      if (bucket !== toneBucket) cue.current('detent');
      toneBucket = bucket;
    }, settings);
    fader.addEventListener('input', () => cue.current('detent'), settings);
    return () => { events.abort(); host.replaceChildren(); };
  }, [copy, locale]);

  return <div className={styles.controls} ref={container} />;
}

function SharedKeyboard({ label }: { label: string }) {
  const sound = useInteractionSound();
  return <InstrumentViewport label={label}>
    <PianoRoll onNoteOn={sound.noteOn} onNoteOff={sound.noteOff} />
  </InstrumentViewport>;
}

function Comparison({ language }: { language: unknown }) {
  const copy = language === 'ru' ? russian : english;
  const [enabled, setEnabled] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(65);
  const [feedback, setFeedback] = useState(true);

  return (
    <div className={styles.fixture}>
      <p>{copy.instructions}</p>
      <div className={styles.settings}>
        <Button label={enabled ? copy.disable : copy.enable} icon="sound" onActivate={() => setEnabled(!enabled)} />
        <Switch label={copy.mute} checked={muted} onCheckedChange={setMuted} />
        <Switch label={copy.feedback} checked={feedback} onCheckedChange={setFeedback} />
        <label className={styles.volume}>
          {copy.volume}
          <input type="range" min="0" max="100" value={volume} onChange={(event) => setVolume(event.currentTarget.valueAsNumber)} />
        </label>
      </div>
      <InteractionSoundProvider enabled={enabled} muted={muted} feedback={feedback} volume={volume}>
        <div className={styles.columns}>
          <section aria-label={copy.source} className={styles.panel}>
            <h2>{copy.source}</h2>
            <PrototypeControls copy={copy} />
          </section>
          <section aria-label={copy.canonical} className={styles.panel}>
            <h2>{copy.canonical}</h2>
            <div className={styles.controls}>
              <Button label={copy.action} />
              <Switch label={copy.labels} defaultChecked />
              <SegmentedControl label={copy.instrument} options={options(copy)} defaultValue="piano" />
              <div className={styles.ranges}>
                <RotaryKnob label={copy.tone} defaultValue={60} detentInterval={4} />
                <SteppedFader label={copy.level} defaultValue={65} step={1} />
              </div>
            </div>
          </section>
        </div>
        <SharedKeyboard label={copy.keyboard} />
      </InteractionSoundProvider>
    </div>
  );
}

const meta = {
  title: '08 Integration Examples/Interaction Sound',
  tags: ['autodocs'],
  render: (_, { globals }) => <Comparison language={globals.language} />,
  parameters: {
    docs: {
      description: {
        component: 'The first column preserves the original Workshop cue wiring as archival test evidence. Both columns use the same canonical Web Components and audio service. Settings stay in this example. Interface feedback affects tactile cues, while mute and volume also affect the piano. Playback starts after opting in and following a real browser gesture.',
      },
    },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const WorkshopComparison: Story = {
  play: async ({ canvas, globals }) => {
    const copy = globals.language === 'ru' ? russian : english;
    await expect(canvas.getByRole('button', { name: copy.enable })).toBeVisible();
    await expect(canvas.getByRole('region', { name: copy.source })).toBeVisible();
    await expect(canvas.getByRole('region', { name: copy.canonical })).toBeVisible();
    await expect(canvas.getByRole('slider', { name: copy.volume })).toHaveValue('65');
  },
};
