import { useMemo } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn } from 'storybook/test';
import { BlockExample } from './BlockExample';
import type { BlockType, LearningBlockProps } from './index';
import { blockFixture, intervalDemo } from './learningFixtures';

type CatalogArgs = Pick<LearningBlockProps, 'onAttempt' | 'onComplete'> & {
  language: 'en' | 'ru';
  type: BlockType;
  feedbackTone: 'success' | 'retry';
  compact: boolean;
};

function CatalogExample({ language, type, feedbackTone, compact, onComplete, onAttempt }: CatalogArgs) {
  const fixture = useMemo(() => blockFixture(type, language, feedbackTone), [type, language, feedbackTone]);
  return <BlockExample {...fixture} language={language} compact={compact} onComplete={onComplete} onAttempt={onAttempt} />;
}

const meta = {
  title: '06 Learning Blocks/Block Catalog',
  component: CatalogExample,
  tags: ['autodocs'],
  args: { language: 'en', type: 'introduction', feedbackTone: 'retry', compact: false, onComplete: fn(), onAttempt: fn() },
  argTypes: {
    language: { control: false, description: 'Uses the global language toolbar.' },
    type: { control: false, description: 'Registered schema-v1 block discriminant.' },
    feedbackTone: { control: 'inline-radio', options: ['success', 'retry'], if: { arg: 'type', eq: 'feedback' } },
    compact: { control: 'boolean' },
    onComplete: { control: false },
    onAttempt: { control: false },
  },
  render: (args, { globals }) => <CatalogExample {...args} language={globals.language === 'ru' ? 'ru' : 'en'} />,
  parameters: {
    docs: {
      description: {
        component: 'The existing registry and renderer power these examples. Expand a hint, play a diagram or sample, or answer an exercise. The catalog fixtures are demonstration content. The language toolbar also shows Russian UI-review translations with the same note values and answer keys.',
      },
    },
  },
} satisfies Meta<CatalogArgs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Introduction: Story = {};
export const Explanation: Story = { args: { type: 'explanation' } };
export const Definition: Story = { args: { type: 'definition' } };
export const InteractiveDemonstration: Story = { args: { type: 'interactive-demonstration' } };
export const PilotInterval: Story = {
  args: { type: 'interactive-demonstration', compact: true },
  globals: { language: 'en' },
  render: ({ compact, onComplete }) => <BlockExample language="en" compact={compact} block={intervalDemo()} onComplete={onComplete} />,
  async play({ args, canvas, userEvent }) {
    const dial = canvas.getByRole('slider');
    dial.focus();
    await userEvent.keyboard('{End}');
    await expect(dial).toHaveAttribute('aria-valuenow', '12');
    await expect(args.onComplete).toHaveBeenCalledWith(intervalDemo().id);
    await userEvent.click(canvas.getByRole('button', { name: 'Listen' }));
    await expect(dial).toHaveAttribute('aria-valuenow', '12');
  },
};
export const AudioExample: Story = { args: { type: 'audio-example' } };
export const Comparison: Story = { args: { type: 'comparison' } };
export const PracticeInstructions: Story = { args: { type: 'practice-instructions' } };
export const IndependentPractice: Story = { args: { type: 'independent-practice' } };
export const KnowledgeCheck: Story = { args: { type: 'knowledge-check' } };
export const Hint: Story = { args: { type: 'hint' } };
export const Feedback: Story = { args: { type: 'feedback' } };
export const Summary: Story = { args: { type: 'summary' } };
export const LessonCompletion: Story = { args: { type: 'lesson-completion' } };

export const LongRussianExplanation: Story = {
  args: { type: 'explanation', compact: true },
  globals: { language: 'ru' },
  async play({ canvas, userEvent }) {
    await expect(canvas.getByRole('heading', { name: 'Большая терция' })).toBeVisible();
    await userEvent.click(canvas.getByText('Подробнее', { selector: 'summary' }));
    await expect(canvas.getByText(/На клавиатуре сыграйте C4/)).toBeVisible();
  },
};

export const ChoiceFlow: Story = {
  args: { type: 'knowledge-check' },
  globals: { language: 'en' },
  async play({ args, canvas, userEvent }) {
    const second = canvas.getByRole('radio', { name: 'Major second' });
    const third = canvas.getByRole('radio', { name: 'Major third' });
    const check = canvas.getByRole('button', { name: 'Check answer' });
    await expect(second).toHaveAttribute('aria-checked', 'false');
    second.focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(third).toHaveFocus();
    await expect(third).toHaveAttribute('aria-checked', 'true');
    await userEvent.click(check);
    await expect(canvas.getByRole('status')).toHaveTextContent('C → E spans four semitones');
    await expect(args.onAttempt).toHaveBeenCalledWith(expect.objectContaining({ answer: 'third', correct: true }));
    await expect(args.onComplete).toHaveBeenCalledWith('preview');
  },
};

export const ComparisonFlow: Story = {
  args: { type: 'comparison' },
  globals: { language: 'en' },
  async play({ args, canvas, userEvent }) {
    await userEvent.click(canvas.getByRole('button', { name: 'Listen: Major second' }));
    await expect(args.onComplete).not.toHaveBeenCalled();
    await userEvent.click(canvas.getByRole('button', { name: 'Listen: Major third' }));
    await expect(args.onComplete).toHaveBeenCalledWith('preview');
  },
};
