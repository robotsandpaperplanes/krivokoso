import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { PlaygroundDetails } from '../../patterns';
import { Button } from '../../primitives';
import { InteractionSoundProvider } from '../../sound';
import { GuitarFretboard, InstrumentViewport, PianoRoll } from '../Instrument';
import { RhythmPlayground, type RhythmPlaygroundProps } from './RhythmPlayground';
import type { TimingExample } from './rhythmModel';
import { useRhythmCopy } from './rhythmCopy';
import styles from './Rhythm.module.css';

const EXAMPLE: TimingExample = {
  meter: '4/4',
  bpm: 96,
  durationMs: 2500,
  matches: [
    { expectedMs: 0, tapMs: 0 },
    { expectedMs: 625, tapMs: 572 },
    { expectedMs: 1250, tapMs: null },
    { expectedMs: 1875, tapMs: 1942 },
  ],
  extraTapsMs: [2260],
};

function WithControlSound(args: RhythmPlaygroundProps) {
  const copy = useRhythmCopy();
  const [sound, setSound] = useState(false);
  return <InteractionSoundProvider enabled={sound}>
    <RhythmPlayground {...args} />
    <div className={styles.storySound}>
      <Button label={copy.cues} toggle selected={sound} tone="dark" icon="sound"
        disabled={args.disabled} onActivate={({ selected }) => setSound(selected)} />
    </div>
  </InteractionSoundProvider>;
}

function SwitchingWorkspace() {
  const [activeId, setActiveId] = useState('rhythm');
  const copy = useRhythmCopy();
  const instruments = [
    { id: 'piano-roll', href: '#piano-roll', label: copy.piano },
    { id: 'guitar-fretboard', href: '#guitar-fretboard', label: copy.guitar },
    { id: 'rhythm', href: '#rhythm', label: copy.rhythm },
  ];
  const active = instruments.find(({ id }) => id === activeId)!;
  return <div className={styles.workspace} onClick={(event) => {
    const href = (event.target as Element).closest('a')?.getAttribute('href');
    const next = instruments.find((instrument) => instrument.href === href);
    if (!next) return;
    event.preventDefault();
    setActiveId(next.id);
  }}>
    <PlaygroundDetails tool={{ id: activeId, title: active.label, description: '' }} instruments={instruments}>
      <InstrumentViewport label={active.label}>
        {activeId === 'piano-roll' && <PianoRoll />}
        {activeId === 'guitar-fretboard' && <GuitarFretboard />}
        {activeId === 'rhythm' && <RhythmPlayground initialMeter="6/8" withinViewport />}
      </InstrumentViewport>
    </PlaygroundDetails>
  </div>;
}

const meta = {
  title: '04 Musical Instruments/Rhythm Playground',
  component: RhythmPlayground,
  tags: ['autodocs'],
  render: (args) => <WithControlSound key={JSON.stringify(args)} {...args} />,
  args: { initialMeter: '4/4', initialBpm: 96, initialMode: 'sequencer', timingExample: EXAMPLE },
  argTypes: {
    initialBpm: { control: { type: 'number', min: 40, max: 200, step: 1 }, description: 'Initial BPM in the selected meter’s tempo unit.' },
    initialMeter: { description: 'Initial meter. The instrument keeps edits per meter in local state.' },
    initialMode: { description: 'Initial metronome, sequencer or tap-along view.' },
    initialPattern: { control: false, description: 'Per-unit accents and between-unit bridges for the initial meter.' },
    timingExample: { control: false, description: 'Fixed, explicitly identified timing example. Independent of practice-pad taps.' },
    showTimingInitially: { description: 'Opens the timing example on entry to the tap-along view.' },
    disabled: { description: 'Disables edits, transport and pad.' },
    withinViewport: { control: false, description: 'The switching host already supplies the shared Instrument Viewport.' },
  },
  parameters: {
    docs: { description: { component: 'A one-measure instrument prototype. Pulse, transport cursor and attacks are visual. Optional tactile cues use Nota’s scoped sound provider. Tap-along counts input events and shows a separate fixed timing example.' } },
  },
} satisfies Meta<typeof RhythmPlayground>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Sequencer: Story = {
  args: { initialPattern: { accents: [3, 1, 2, 0], bridges: [true, false, false] } },
};
export const CompoundMeter: Story = {
  args: { initialMeter: '6/8', initialBpm: 84, initialPattern: { accents: [3, 0, 1, 2, 0, 1], bridges: [true, true, false, false, false] } },
};
export const AdditiveMeter: Story = {
  args: { initialMeter: '8/8', initialBpm: 168, initialPattern: { accents: [3, 1, 0, 2, 0, 1, 2, 1], bridges: [true, false, false, false, false, true, false] } },
};
export const TapAlong: Story = { args: { initialMode: 'practice', showTimingInitially: true } };
export const Metronome: Story = { args: { initialMeter: '6/8', initialMode: 'metronome' } };
export const Disabled: Story = {
  args: { initialMode: 'practice', disabled: true, showTimingInitially: true },
};
export const LightRussian: Story = {
  name: 'Русский · Light',
  globals: { language: 'ru', theme: 'light' },
  args: { ...CompoundMeter.args, initialMode: 'practice', showTimingInitially: true },
};
export const Tablet: Story = { args: CompoundMeter.args, globals: { viewport: { value: 'tablet', isRotated: false } } };
export const Mobile: Story = { args: AdditiveMeter.args, globals: { viewport: { value: 'mobile2', isRotated: false } } };

export const Editing: Story = {
  globals: { language: 'en' },
  play: async ({ canvas, canvasElement, userEvent }) => {
    const fader = canvas.getByRole('slider', { name: /Accent for step 2/ });
    fader.focus();
    await userEvent.keyboard('{End}');
    await expect(fader).toHaveAttribute('aria-valuenow', '3');
    const bridge = canvas.getByRole('button', { name: 'Join steps 1 and 2' });
    await userEvent.click(bridge);
    await expect(bridge).toHaveAttribute('aria-pressed', 'true');
    await expect(fader).toHaveAccessibleName(/Continuation/);
    await expect(canvasElement.querySelector('[data-duration="half"]')).toBeInTheDocument();
    await userEvent.click(bridge);
    await expect(fader).toHaveAttribute('aria-valuenow', '3');
    await expect(fader).toHaveAccessibleName('Accent for step 2');
    fader.focus();
    await userEvent.keyboard('{Home}');
    await expect(canvasElement.querySelector('[data-rest="true"]')).toBeInTheDocument();
  },
};

export const WorkspaceSwitching: Story = {
  render: () => <SwitchingWorkspace />,
};
