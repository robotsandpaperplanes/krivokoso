import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, waitFor } from 'storybook/test';
import { GuitarFretboard, InstrumentViewport } from './Instrument';
import type { InstrumentProps } from './Instrument';
import { getInstrumentCopy, useStoryAudio } from './fixtures';
import styles from './InstrumentStories.module.css';

type StoryArgs = InstrumentProps & { sound: boolean };

function Preview({ language, sound, onNoteOn, onNoteOff, ...args }: StoryArgs & { language: unknown }) {
  const copy = getInstrumentCopy(language);
  const audio = useStoryAudio(sound && !args.disabled);
  return (
    <div className={styles.examples}>
      <p>{args.disabled ? copy.readOnlyHint : copy.guitarHint}</p>
      <InstrumentViewport label={copy.guitar}>
        <GuitarFretboard
          {...args}
          onNoteOn={(note) => { audio.noteOn(note); onNoteOn?.(note); }}
          onNoteOff={(note) => { audio.noteOff(note); onNoteOff?.(note); }}
        />
      </InstrumentViewport>
    </div>
  );
}

const meta = {
  title: '04 Musical Instruments/Guitar Fretboard',
  component: GuitarFretboard,
  tags: ['autodocs'],
  render: (args, { globals }) => <Preview {...args} language={globals.language} />,
  args: { labels: true, disabled: false, sound: true, onNoteOn: fn(), onNoteOff: fn() },
  argTypes: {
    highlightedPitches: { description: 'MIDI pitches to mark independently of sounding notes.', control: 'object' },
    matchPitchClass: { description: 'Mark the same pitch classes across strings and octaves.' },
    feedback: { description: 'Host-defined success or retry, announced through a status region.' },
    sound: { description: 'Story host audio only. GuitarFretboard emits events and has no implicit audio.', control: 'boolean' },
    onNoteOn: { control: false, description: 'Reports MIDI pitch, voice ID, timbre and input source. Click-only activation plays a short note with its own release.' },
    onNoteOff: { control: false, description: 'Releases a voice by its ID; also reports its MIDI pitch.' },
  },
  parameters: {
    docs: {
      description: {
        component: 'The existing six-string Nota fretboard with standard tuning and frets 0–12. Left and right move along a string, up and down change strings, and Home and End move to the open string and twelfth fret. Hold Space/Enter or a pointer to sound a fret. Different fret positions can emit the same pitch while keeping their own voice IDs. The board and string materials stay fixed across themes.',
      },
    },
  },
} satisfies Meta<StoryArgs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, userEvent, args }) => {
    const open = canvasElement.querySelector<HTMLButtonElement>('nota-fretboard [data-string="0"][data-fret="0"]')!;
    const target = canvasElement.querySelector<HTMLButtonElement>('nota-fretboard [data-string="1"][data-fret="1"]')!;
    open.focus();
    await userEvent.keyboard('{ArrowRight}{ArrowDown}');
    await expect(target).toHaveFocus();
    await userEvent.keyboard('{Enter>}');
    await expect(target).toHaveClass('is-playing');
    await expect(args.onNoteOn).toHaveBeenLastCalledWith({
      midi: 60,
      timbre: 'guitar',
      source: 'keyboard',
      voiceId: expect.any(String),
    });
    await userEvent.keyboard('{/Enter}');
    await expect(target).not.toHaveClass('is-playing');
    await expect(args.onNoteOff).toHaveBeenLastCalledWith({ midi: 60, voiceId: expect.any(String) });

    // F03 · Click-only activation has no keyup or pointerup to end the note.
    open.click();
    await expect(args.onNoteOn).toHaveBeenCalledTimes(2);
    await expect(args.onNoteOn).toHaveBeenLastCalledWith({
      midi: 64, timbre: 'guitar', source: 'click', voiceId: expect.any(String),
    });
    await waitFor(() => expect(args.onNoteOff).toHaveBeenCalledTimes(2));
    await expect(open).not.toHaveClass('is-playing');
  },
};

export const Highlighted: Story = {
  args: { highlightedPitches: [60, 64, 67], matchPitchClass: true },
  parameters: { docs: { description: { story: 'Marks C-major pitch classes on every matching string and fret.' } } },
};

export const ReadOnly: Story = {
  args: { disabled: true, highlightedPitches: [60, 64, 67], sound: false, matchPitchClass: true },
};

export const Russian: Story = {
  name: 'Русский',
  globals: { language: 'ru' },
  args: { highlightedPitches: [60, 64, 67], feedback: { state: 'success' } },
};
