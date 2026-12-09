import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '../primitives/index';
import { Sheet } from './Sheet';
import styles from './Foundation.module.css';

const meta = {
  title: '01 — Foundations/Iconography',
  id: 'foundations-iconography',
  parameters: {
    docs: { description: { component: 'The current Nota action glyphs use visible labels and remain decorative to screen readers.' } },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <Sheet title="Iconography" summary="Five action glyphs from the existing Nota Button. Pair glyphs with clear labels.">
      <section className={styles.panel}>
        <div className={styles.actions}>
          <Button label="Play" icon="play" tone="amber" />
          <Button label="Stop" icon="stop" tone="dark" />
          <Button label="Next" icon="arrow" />
          <Button label="Reset" icon="reset" tone="dark" />
          <Button label="Sound" icon="sound" />
        </div>
      </section>
    </Sheet>
  ),
};
