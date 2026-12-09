import type { CSSProperties } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Sheet } from './Sheet';
import styles from './Foundation.module.css';

const groups = [
  {
    label: 'Surfaces',
    colors: [
      ['Canvas', 'background'],
      ['Surface', 'surface'],
      ['Raised surface', 'surface-raised'],
      ['Recessed surface', 'surface-inset'],
      ['Border', 'border'],
      ['Divider', 'divider'],
    ],
  },
  {
    label: 'Type and interaction',
    colors: [
      ['Primary text', 'text'],
      ['Secondary text', 'text-muted'],
      ['Tertiary text', 'text-subtle'],
      ['Focus', 'focus'],
      ['Accent', 'accent'],
      ['Selection', 'selection'],
    ],
  },
  {
    label: 'Feedback',
    colors: [['Success', 'success'], ['Retry', 'warning'], ['Error', 'error']],
  },
  {
    label: 'Musical materials',
    colors: [
      ['White key', 'music-white-key'],
      ['Black key', 'music-black-key'],
      ['Fretboard', 'music-fretboard'],
      ['Readout', 'music-display-ink'],
      ['Sounding note', 'music-highlight'],
    ],
  },
];

const meta = {
  title: '01 — Foundations/Colors',
  id: 'foundations-colors',
  parameters: {
    docs: { description: { component: 'Semantic color roles inherit the selected surface theme. Instrument materials stay constant.' } },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <Sheet title="Color" summary="Ash-blue studio surfaces, warm ivory type, and amber feedback for the dark Nota theme.">
      <div className={styles.grid}>
        {groups.map(({ label, colors }) => (
          <section className={styles.palette} key={label}>
            <h2 className={styles.heading}>{label}</h2>
            {colors.map(([name, token]) => (
              <div className={styles.colorRow} key={token}>
                <span
                  className={styles.colorChip}
                  style={{ '--demo-color': `var(--nota-${token})` } as CSSProperties}
                  aria-hidden="true"
                />
                <span>{name}<code className={styles.token}>--nota-{token}</code></span>
              </div>
            ))}
          </section>
        ))}
      </div>
    </Sheet>
  ),
};
