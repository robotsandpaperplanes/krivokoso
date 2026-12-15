import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { useScopedAudio } from '../sound/scopedAudio';
import { ControlElement } from './ControlElement';
import './kit-display.js';
import './workshop-challenges.js';

type Specimen = 'nota-lesson-display' | 'nota-chord-builder' | 'nota-interval-meter';
type Audition = { notes: number[]; pattern: 'sequence' | 'together'; duration?: number };

function WorkshopEvidence({ tag }: { tag: Specimen }) {
  const audio = useScopedAudio({ muted: false, volume: 65, feedback: true });
  return <>
    <p lang="en">Archived Workshop example. Its fixed exercise is independent of the Pilot course and saves no progress.</p>
    <ControlElement tag={tag} attributes={{}} events={{
      audition(event) {
        const { notes, pattern, duration = 650 } = (event as CustomEvent<Audition>).detail;
        audio.current?.play({ notes, pattern, durationMs: pattern === 'sequence' ? 500 : duration, spacingMs: 550 });
      },
    }} />
  </>;
}

const meta = {
  title: '08 Integration Examples/Workshop Evidence',
  component: WorkshopEvidence,
  parameters: {
    docs: {
      description: {
        component: 'Archival test fixtures for the original C-major display, chord builder and fixed fifth challenge. These examples only load in Storybook. Use LearningBlock for authored exercises.',
      },
    },
  },
} satisfies Meta<typeof WorkshopEvidence>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Display: Story = {
  args: { tag: 'nota-lesson-display' },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('.nk-lesson-message')).toBeVisible();
  },
};
export const ChordBuilder: Story = {
  args: { tag: 'nota-chord-builder' },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll('[data-note]')).toHaveLength(12);
    await expect(canvasElement.querySelector('[data-action=check]')).toBeDisabled();
  },
};
export const IntervalMeter: Story = {
  args: { tag: 'nota-interval-meter' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('slider')).toHaveAttribute('max', '12');
  },
};
