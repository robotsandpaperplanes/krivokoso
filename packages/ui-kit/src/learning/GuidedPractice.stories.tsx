import { useMemo } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn } from 'storybook/test';
import { BlockExample } from './BlockExample';
import type { LearningBlockProps } from './LearningBlock';
import { buildGuidedPractice } from './learningFixtures';

interface StoryArgs extends Pick<LearningBlockProps, 'onAttempt' | 'onComplete'> {
  language: 'en' | 'ru';
  instrument: 'piano' | 'fretboard';
  maxAttempts: number | null;
  compact: boolean;
}

function GuidedExample({ language, instrument, maxAttempts, compact, onAttempt, onComplete }: StoryArgs) {
  const fixture = useMemo(() => buildGuidedPractice(language, instrument, maxAttempts), [language, instrument, maxAttempts]);
  return (
    <BlockExample
      key={`${instrument}:${maxAttempts}`}
      {...fixture}
      language={language}
      compact={compact}
      onAttempt={onAttempt}
      onComplete={onComplete}
    />
  );
}

const meta = {
  title: '06 Learning Blocks/Guided Practice',
  component: GuidedExample,
  tags: ['autodocs'],
  args: { language: 'en', instrument: 'piano', maxAttempts: null, compact: false, onAttempt: fn(), onComplete: fn() },
  argTypes: {
    language: { control: false, description: 'Uses the Storybook language toolbar.' },
    instrument: { control: 'inline-radio', options: ['piano', 'fretboard'] },
    maxAttempts: { control: { type: 'number', min: 1, step: 1 }, description: 'Optional positive limit. Null allows retries.' },
    compact: { control: 'boolean', description: 'Constrain the story to a narrow container. The instrument keeps its own scroll region.' },
    onAttempt: { control: false, description: 'Emits attempt number, block and exercise IDs, answer, correctness and hint count.' },
    onComplete: { control: false, description: 'Emits the block ID on a correct submission.' },
  },
  render: (args, { globals }) => <GuidedExample {...args} language={globals.language === 'ru' ? 'ru' : 'en'} />,
  parameters: {
    docs: {
      description: {
        component: 'The canonical LearningBlock renders the configured instrument and calls the existing exercise engine. The approved English fixture is “Build C major” from the Nota pilot. The Russian fixture translates example copy for UI review. Use the original lesson reference to resolve content version and curriculum status.',
      },
    },
  },
} satisfies Meta<StoryArgs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Guitar: Story = { args: { instrument: 'fretboard' } };
export const Russian: Story = { globals: { language: 'ru' } };
export const Compact: Story = { args: { compact: true } };

export const RetryFlow: Story = {
  globals: { language: 'en' },
  async play({ args, canvas, canvasElement, userEvent }) {
    const check = canvas.getByRole('button', { name: 'Check answer' });
    const result = () => canvasElement.querySelector('.block-result');
    const playNotes = async (notes: number[]) => {
      for (const note of notes) {
        const key = canvasElement.querySelector<HTMLButtonElement>(`nota-piano [data-midi="${note}"]`);
        if (!key) throw new Error(`Missing piano note ${note}`);
        key.focus();
        await userEvent.keyboard('{Enter}');
      }
    };

    check.focus();
    await userEvent.keyboard('a');
    await expect(canvas.getByText('Selected (0/3): —')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Hint' }));
    await expect(canvas.getByText(/any octave and selection order work/i)).toBeVisible();
    await playNotes([60, 63, 67]);
    await userEvent.click(check);
    await expect(result()).toHaveTextContent('Select their pitch classes.');
    await expect(args.onAttempt).toHaveBeenNthCalledWith(1, expect.objectContaining({
      blockId: 'guided-chord', exerciseId: 'guided-chord', answer: [60, 63, 67], correct: false, hintsUsed: 1,
    }));
    await expect(args.onComplete).not.toHaveBeenCalled();

    await userEvent.click(canvas.getByRole('button', { name: 'Clear answer' }));
    await playNotes([79, 72, 76]);
    await userEvent.click(check);
    await expect(result()).toHaveTextContent('C, E and G form C major');
    await expect(args.onAttempt).toHaveBeenNthCalledWith(2, expect.objectContaining({ answer: [79, 72, 76], correct: true }));
    await expect(args.onComplete).toHaveBeenCalledWith('guided-chord');
    await expect(check).toBeDisabled();
  },
};

export const LimitedAttempts: Story = {
  args: { maxAttempts: 1 },
  globals: { language: 'en' },
  async play({ canvas, userEvent }) {
    const check = canvas.getByRole('button', { name: 'Check answer' });
    await userEvent.click(check);
    await expect(canvas.getByText(/Attempt limit reached/)).toBeVisible();
    await expect(check).toBeDisabled();
  },
};
