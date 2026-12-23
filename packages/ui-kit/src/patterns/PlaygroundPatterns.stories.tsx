import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { useState } from 'react';
import { GuitarFretboard, InstrumentViewport, PianoRoll } from '../instruments/Instrument';
import { useNotaLocale } from '../locale';
import { PlaygroundDetails, PlaygroundTile } from './PlaygroundPatterns';

const piano = {
  id: 'piano-roll', title: { en: 'Piano Roll', ru: 'Пианоролл', es: 'Teclado de piano' },
  description: { en: 'Play a scale on the keys.', ru: 'Сыграйте гамму на клавишах.', es: 'Toca una escala en el teclado.' },
};
const guitar = {
  id: 'guitar-fretboard', title: { en: 'Guitar Fretboard', ru: 'Гриф гитары', es: 'Diapasón de guitarra' },
  description: { en: 'Find the same notes on six strings.', ru: 'Найдите те же ноты на шести струнах.', es: 'Busca las mismas notas en seis cuerdas.' },
};
const rhythm = {
  id: 'rhythm', title: { en: 'Rhythm', ru: 'Ритм', es: 'Ritmo' },
  description: { en: 'Pulse and tempo.', ru: 'Пульс и темп.', es: 'Pulso y tempo.' },
};
const unavailable = { en: 'In development', ru: 'В разработке', es: 'En desarrollo' };

function Cards() {
  const { language } = useNotaLocale();
  return <div className="workspace-catalog"><div className="workspace-grid workspace-grid--playground">
    <PlaygroundTile tool={piano} href="#piano-roll" />
    <PlaygroundTile tool={guitar} href="#guitar-fretboard" />
    <PlaygroundTile tool={rhythm} unavailable={unavailable[language]} />
  </div></div>;
}

function Switching() {
  const [tool, select] = useState(piano);
  const { language } = useNotaLocale();
  const instruments = [piano, guitar].map(({ id, title }) => ({ id, href: '#' + id, label: title[language] }));
  return <div onClick={event => {
    const link = (event.target as Element).closest('a');
    if (!link) return;
    event.preventDefault();
    select(link.hash === '#' + piano.id ? piano : guitar);
  }}>
    <PlaygroundDetails tool={tool} instruments={instruments}>
      <InstrumentViewport label={tool.title[language]}>
        {tool === piano ? <PianoRoll /> : <GuitarFretboard />}
      </InstrumentViewport>
    </PlaygroundDetails>
  </div>;
}

const meta = {
  title: '07 Composite Patterns/Playground',
  parameters: {
    docs: { description: { component: 'Playable tools use links. Future tools show their availability without offering a destination. The host owns history, playback and practice settings. The switching example is silent.' } },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Catalog: Story = {
  render: () => <Cards />,
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('link')).toHaveLength(2);
    await expect(canvas.getByRole('article').querySelector('a')).toBeNull();
    await expect(canvas.getAllByRole('heading', { level: 2 })).toHaveLength(3);
  },
};

export const Mobile: Story = {
  globals: { theme: 'light', language: 'ru' },
  render: () => <div style={{ maxInlineSize: 390 }}><Cards /></div>,
};

export const InstrumentLinks: Story = {
  render: () => <Switching />,
  play: async ({ canvas, canvasElement, userEvent }) => {
    const [pianoLink, guitarLink] = canvas.getAllByRole('link');
    await canvasElement.ownerDocument.fonts.ready;
    const viewport = canvasElement.querySelector('.nk-instrument-viewport')!;
    const before = viewport.getBoundingClientRect();
    await expect(pianoLink).toHaveAttribute('aria-current', 'page');
    guitarLink.focus();
    await userEvent.keyboard('{Enter}');
    await expect(guitarLink).toHaveFocus();
    await expect(guitarLink).toHaveAttribute('aria-current', 'page');
    await expect(viewport.querySelector('nota-fretboard')).toBeVisible();
    const after = viewport.getBoundingClientRect();
    await expect(after.toJSON()).toEqual(before.toJSON());
    await userEvent.click(pianoLink);
    await expect(viewport.querySelector('nota-piano')).toBeVisible();
  },
};
