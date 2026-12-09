import { useState, type CSSProperties } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '../primitives/index';
import { Sheet } from './Sheet';
import styles from './Foundation.module.css';

type MotionArgs = { duration: 'fast' | 'normal' | 'slow' };

const meta = {
  title: '01 — Foundations/Motion',
  id: 'foundations-motion',
  args: { duration: 'normal' },
  argTypes: {
    duration: {
      control: 'select',
      options: ['fast', 'normal', 'slow'],
      description: 'Selects the 120 ms, 180 ms or 300 ms semantic duration. All collapse with reduced motion.',
    },
  },
} satisfies Meta<MotionArgs>;

export default meta;
type Story = StoryObj<MotionArgs>;

function MotionSpecimen({ duration }: MotionArgs) {
  const [shifted, setShifted] = useState(false);

  return (
    <Sheet title="Motion" summary="Brief transitions acknowledge interaction. Reduced-motion mode preserves the state change without animation.">
      <section className={styles.panel}>
        <div className={styles.actions}>
          <Button label="Move indicator" tone="dark" onActivate={() => setShifted(value => !value)} />
          <code className={styles.token}>--nota-duration-{duration}</code>
        </div>
        <div className={styles.track} data-shifted={shifted} aria-hidden="true">
          <div
            className={styles.sliderChip}
            style={{ '--demo-duration': `var(--nota-duration-${duration})` } as CSSProperties}
          />
        </div>
        <output className={styles.caption}>{shifted ? 'Indicator at the second position' : 'Indicator at the first position'}</output>
      </section>
    </Sheet>
  );
}

export const Default: Story = {
  render: ({ duration }) => <MotionSpecimen duration={duration} />,
};
