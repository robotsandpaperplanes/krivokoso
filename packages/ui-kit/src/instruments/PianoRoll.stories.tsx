import { NotaLocaleProvider } from '../locale';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, waitFor } from 'storybook/test';
import { InstrumentViewport, PianoRoll } from './Instrument';
import type { PianoRollProps } from './Instrument';
import { getInstrumentCopy, useStoryAudio } from './fixtures';
import styles from './InstrumentStories.module.css';

type StoryArgs = PianoRollProps & { sound: boolean };

function Preview({ language, sound, onNoteOn, onNoteOff, ...args }: StoryArgs & { language: unknown }) {
  const copy = getInstrumentCopy(language);
  const audio = useStoryAudio(sound && !args.disabled);
  return (
    <div className={styles.examples}>
      <p>{args.disabled ? copy.readOnlyHint : copy.pianoHint}</p>
      <InstrumentViewport label={copy.piano}>
        <PianoRoll
          {...args}
          onNoteOn={(note) => { audio.noteOn(note); onNoteOn?.(note); }}
          onNoteOff={(note) => { audio.noteOff(note); onNoteOff?.(note); }}
        />
      </InstrumentViewport>
    </div>
  );
}

const meta = {
  title: '04 Musical Instruments/Piano Roll',
  component: PianoRoll,
  tags: ['autodocs'],
  render: (args, { globals }) => <Preview {...args} language={globals.language} />,
  args: {
    labels: true,
    disabled: false,
    matchPitchClass: false,
    shortcutScope: 'focused',
    sound: true,
    onNoteOn: fn(),
    onNoteOff: fn(),
  },
  argTypes: {
    highlightedPitches: { description: 'MIDI pitches to mark independently of sounding notes.', control: 'object' },
    matchPitchClass: { description: 'Show each matching note in every octave when true.' },
    feedback: { description: 'Host-defined success or retry, announced through a status region.' },
    shortcutScope: { control: 'radio', options: ['focused', 'page'] },
    sound: { description: 'Story host audio only. PianoRoll emits events and has no implicit audio.', control: 'boolean' },
    onNoteOn: { control: false, description: 'Reports MIDI pitch, voice ID, timbre and input source. Click-only activation plays a short note with its own release.' },
    onNoteOff: { control: false, description: 'Releases a voice by its ID; also reports its MIDI pitch.' },
  },
  parameters: {
    docs: {
      description: {
        component: 'The existing 25-key C4–C6 Nota piano. Arrow keys move chromatically, Home and End reach the endpoints, and Space/Enter or focused letter shortcuts sustain a note until released. Place it directly in an InstrumentViewport to share the fretboard dimensions. Note labels, host feedback and highlights are independent of playback. The key colors are fixed musical materials across themes.',
      },
    },
  },
} satisfies Meta<StoryArgs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, userEvent, args }) => {
    const first = canvasElement.querySelector<HTMLButtonElement>('nota-piano [data-midi="60"]')!;
    const second = canvasElement.querySelector<HTMLButtonElement>('nota-piano [data-midi="61"]')!;
    first.focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(second).toHaveFocus();
    await userEvent.keyboard('{Enter>}');
    await expect(second).toHaveClass('is-playing');
    await expect(args.onNoteOn).toHaveBeenLastCalledWith({
      midi: 61,
      timbre: 'piano',
      source: 'keyboard',
      voiceId: expect.any(String),
    });
    await userEvent.keyboard('{/Enter}');
    await expect(second).not.toHaveClass('is-playing');
    await expect(args.onNoteOff).toHaveBeenLastCalledWith({ midi: 61, voiceId: expect.any(String) });

    // F03 · Click-only activation has no keyup or pointerup to end the note.
    first.click();
    await expect(args.onNoteOn).toHaveBeenCalledTimes(2);
    await expect(args.onNoteOn).toHaveBeenLastCalledWith({
      midi: 60, timbre: 'piano', source: 'click', voiceId: expect.any(String),
    });
    await waitFor(() => expect(args.onNoteOff).toHaveBeenCalledTimes(2));
    await expect(first).not.toHaveClass('is-playing');
  },
};

export const Highlighted: Story = {
  args: { highlightedPitches: [60, 64, 67], matchPitchClass: true },
  parameters: { docs: { description: { story: 'Marks C, E and G across octaves while leaving every key playable.' } } },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('nota-piano [data-midi="60"]')).toHaveAttribute('data-nk-highlighted');
    await expect(canvasElement.querySelector('nota-piano [data-midi="72"]')).toHaveAttribute('data-nk-highlighted');
    await expect(canvasElement.querySelector('nota-piano [data-midi="61"]')).not.toHaveAttribute('data-nk-highlighted');
  },
};

export const ReadOnly: Story = {
  args: { disabled: true, highlightedPitches: [60, 64, 67], sound: false },
};

export const Feedback: Story = {
  args: { highlightedPitches: [60, 64, 67], feedback: { state: 'success' } },
};

export const Russian: Story = {
  name: 'Русский',
  globals: { language: 'ru' },
  args: { highlightedPitches: [60, 64, 67], feedback: { state: 'retry' } },
};

/** A toolbar change must never overwrite a nested specimen's notation or locale. */
export const IndependentLocales: Story = {
  render: () => <div className={styles.examples}>
    <NotaLocaleProvider value={{ language: 'es', notation: 'letters' }}>
      <div lang="es"><InstrumentViewport label="Piano"><PianoRoll /></InstrumentViewport></div>
    </NotaLocaleProvider>
    <NotaLocaleProvider value={{ language: 'ru', notation: 'solfege' }}>
      <div lang="ru"><InstrumentViewport label="Пианино"><PianoRoll /></InstrumentViewport></div>
    </NotaLocaleProvider>
  </div>,
  play: async ({ canvasElement }) => {
    const keys = canvasElement.querySelectorAll('nota-piano [data-midi="60"]');
    await expect(keys[0]).toHaveAccessibleName(/Tocar C4/);
    await expect(keys[1]).toHaveAccessibleName(/Играть До4/);
  },
};
