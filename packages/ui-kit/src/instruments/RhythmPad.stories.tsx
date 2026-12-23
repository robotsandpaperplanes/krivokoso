import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn } from 'storybook/test';
import { RhythmPad } from './RhythmPad';
import type { RhythmPadProps } from './RhythmPad';
import { useStoryAudio } from './fixtures';
import styles from './InstrumentStories.module.css';

type StoryArgs = RhythmPadProps & { sound: boolean };

function Preview({ sound, onAudioUnlock, onPadStrike, onRhythmBeat, ...args }: StoryArgs) {
  const audio = useStoryAudio(sound && !args.disabled);
  return (
    <div className={styles.pad}>
      <RhythmPad
        {...args}
        onAudioUnlock={() => { audio.unlock(); onAudioUnlock?.(); }}
        onPadStrike={() => { audio.strike(); onPadStrike?.(); }}
        onRhythmBeat={(beat) => { audio.beat(beat); onRhythmBeat?.(beat); }}
      />
    </div>
  );
}

const meta = {
  title: '03 Musical Controls/Rhythm Pad',
  tags: ['autodocs'],
  component: RhythmPad,
  render: (args) => <Preview {...args} />,
  args: { tempo: 90, disabled: false, sound: true, onAudioUnlock: fn(), onPadStrike: fn(), onRhythmBeat: fn() },
  argTypes: {
    tempo: { control: { type: 'number', min: 40, max: 200 }, description: 'Beats per minute. Change before starting a round.' },
    sound: { control: 'boolean', description: 'Story host audio only.' },
    onAudioUnlock: { control: false, description: 'User starts a count-in and requests audio activation.' },
    onPadStrike: { control: false, description: 'A single pointer or keyboard strike.' },
    onRhythmBeat: { control: false, description: 'A click request with accent and a look-ahead delay in seconds.' },
  },
  parameters: {
    docs: {
      description: {
        component: 'The existing tap-practice pad supports free play, a four-beat count-in and an eight-beat exercise. It preserves the timing window and single accepted tap per practice beat. Stop and restart cancel its timers. Screen-reader status conveys timing results and each beat has a labeled outcome. Touch and keyboard use the same practice implementation. Tempo is fixed for an active round.',
      },
    },
  },
} satisfies Meta<StoryArgs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const FreePlay: Story = {
  play: async ({ canvasElement, userEvent, args }) => {
    const pad = canvasElement.querySelector<HTMLButtonElement>('nota-rhythm-pad .nk-rhythm-pad')!;
    pad.focus();
    await userEvent.keyboard(' ');
    await expect(args.onPadStrike).toHaveBeenCalledTimes(1);
    await expect(canvasElement.querySelector('.nk-rhythm-result')).not.toBeEmptyDOMElement();
    await expect(canvasElement.querySelector('nota-rhythm-pad [data-action="stop"]')).toBeDisabled();
  },
};

export const PracticeRound: Story = {
  play: async ({ canvasElement, userEvent, args }) => {
    const start = canvasElement.querySelector<HTMLButtonElement>('nota-rhythm-pad [data-action="start"]')!;
    const stop = canvasElement.querySelector<HTMLButtonElement>('nota-rhythm-pad [data-action="stop"]')!;
    await userEvent.click(start);
    await expect(args.onAudioUnlock).toHaveBeenCalledTimes(1);
    await expect(stop).toBeEnabled();
    const widget = start.closest('nota-rhythm-pad')!;
    const readout = widget.querySelector('.nk-tempo')!;
    widget.setAttribute('tempo', '120');
    await expect(readout).toHaveTextContent(String(args.tempo));
    await userEvent.click(stop);
    await expect(stop).toBeDisabled();
    await expect(readout).toHaveTextContent('120');
  },
};

export const Disabled: Story = { args: { disabled: true, sound: false } };
export const Russian: Story = { name: 'Русский', globals: { language: 'ru' } };
