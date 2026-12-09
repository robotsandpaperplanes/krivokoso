import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn } from 'storybook/test';
import { TheoryExplainer } from './TheoryExplainer';

const meta = {
  title: '05 Music Theory Visualizations/Interactive Explainer',
  component: TheoryExplainer,
  args: { onFrame: fn(), onStart: fn(), onStop: fn(), topic: 'interval' },
  argTypes: {
    topic: { control: 'select', options: ['pitch', 'semitone', 'interval', 'chord', 'quality', 'scale', 'rhythm', 'tempo'] },
  },
  parameters: {
    docs: { description: { component: 'The current eight-topic demonstration monitor and its proportional chromatic diagrams. Use `topic` for an existing scene or `intervals` for a typed interval structure. Buttons expose step, playback and completion interactions. The host can play emitted frames through the Audio Engine; the diagram has no built-in playback connection.' } },
  },
} satisfies Meta<typeof TheoryExplainer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Interval: Story = {
  play: async ({ canvasElement }) => {
    const diagram = canvasElement.querySelector('.nx-diagram');
    await expect(diagram).toHaveAttribute('role', 'img');
    await expect(diagram).toHaveAccessibleName();
  },
};
export const Chord: Story = { args: { topic: 'chord' } };
export const Scale: Story = { args: { topic: 'scale' } };
export const RhythmNotation: Story = { args: { topic: 'rhythm' } };
export const SceneCatalog: Story = { args: { showTopics: true } };
export const ProportionalDistances: Story = {
  render: () => <TheoryExplainer intervals={{ root: 60, intervals: [4, 3], labels: ['C4', 'E4', 'G4'] }} />,
};
