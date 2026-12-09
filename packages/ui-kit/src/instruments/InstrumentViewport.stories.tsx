import { useState } from 'react';
import type { ComponentProps } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { SegmentedControl } from '../primitives/index';
import { GuitarFretboard, InstrumentViewport, PianoRoll } from './Instrument';
import { getInstrumentCopy, useStoryAudio } from './fixtures';
import styles from './InstrumentStories.module.css';

function SwitchingExample({ language, sound }: { language: unknown; sound: boolean }) {
  const copy = getInstrumentCopy(language);
  const [instrument, setInstrument] = useState('piano');
  const audio = useStoryAudio(sound);
  const ActiveInstrument = instrument === 'piano' ? PianoRoll : GuitarFretboard;

  return (
    <div className={styles.examples}>
      <SegmentedControl
        label={copy.selector}
        options={[
          { value: 'piano', label: copy.pianoOption },
          { value: 'guitar', label: copy.guitarOption },
        ]}
        value={instrument}
        onValueChange={setInstrument}
      />
      <p>{copy.switchHint}</p>
      <InstrumentViewport label={instrument === 'piano' ? copy.piano : copy.guitar}>
        <ActiveInstrument labels onNoteOn={audio.noteOn} onNoteOff={audio.noteOff} />
      </InstrumentViewport>
    </div>
  );
}

const meta = {
  title: '04 Musical Instruments/Unified Instrument Viewport',
  component: InstrumentViewport,
  tags: ['autodocs'],
  render: ({ sound }, { globals }) => <SwitchingExample language={globals.language} sound={sound} />,
  args: { sound: true, label: 'Playable instrument', children: null },
  argTypes: {
    label: { control: false, description: 'Accessible name for the instrument group.' },
    children: { control: false, description: 'One visible instrument as a direct child.' },
    sound: { control: 'boolean', description: 'Story host audio only.' },
  },
  parameters: {
    docs: {
      description: {
        component: 'The shared Nota instrument shell reserves the taller of the piano or six-string fretboard plus a scroll rail. It uses 44 px desktop targets and 56 px on coarse pointers. Keep the keys or fretboard in place as direct children and place changing host feedback in a separate stable region. Within the viewport each instrument scrolls horizontally on narrow screens.',
      },
    },
  },
} satisfies Meta<ComponentProps<typeof InstrumentViewport> & { sound: boolean }>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Switching: Story = {
  play: async ({ canvas, canvasElement, userEvent, globals }) => {
    const copy = getInstrumentCopy(globals.language);
    const viewport = canvasElement.querySelector('.nk-instrument-viewport')!;
    const piano = viewport.querySelector('nota-piano')!;
    await expect(piano).toBeInTheDocument();
    const before = viewport.getBoundingClientRect();
    await userEvent.click(canvas.getByRole('radio', { name: copy.guitarOption }));
    await expect(viewport.querySelector('nota-fretboard')).toBeInTheDocument();
    await expect(piano).not.toBeInTheDocument();
    const after = viewport.getBoundingClientRect();
    await expect(Math.abs(after.height - before.height)).toBeLessThan(1);
    await expect(Math.abs(after.width - before.width)).toBeLessThan(1);
    await userEvent.click(canvas.getByRole('radio', { name: copy.pianoOption }));
    await expect(viewport.querySelector('nota-piano')).toBeInTheDocument();
  },
};
