import type { CSSProperties } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Sheet } from './Sheet';
import styles from './Foundation.module.css';

const meta = {
  title: '01 — Foundations/Spacing, Borders and Elevation',
  id: 'foundations-layout',
  parameters: {
    docs: { description: { component: 'Layout uses a small spacing scale, three radii, thin dividers and named elevation. Instrument measurements stay in the shared viewport contract.' } },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const spacing = [4, 8, 12, 16, 24, 32, 48];
const surfaces = [
  ['Inset detail', 'sm', 'none'],
  ['Raised panel', 'md', 'raised'],
  ['Floating surface', 'lg', 'popup'],
];

export const Default: Story = {
  render: () => (
    <Sheet title="Spacing, borders and elevation" summary="The shared scale leaves room for instructional text, input targets and recessed controls.">
      <section className={styles.panel}>
        <h2 className={styles.heading}>Spacing scale</h2>
        {spacing.map((value, index) => (
          <div className={styles.ruler} key={value}>
            <code className={styles.token}>{value}px</code>
            <span className={styles.bar} style={{ '--demo-space': `var(--nota-space-${index + 1})` } as CSSProperties} aria-hidden="true" />
          </div>
        ))}
      </section>
      <section className={styles.panel}>
        <h2 className={styles.heading}>Surfaces</h2>
        <div className={styles.elevation}>
          {surfaces.map(([label, radius, elevation]) => (
            <div
              className={styles.surface}
              key={label}
              style={{
                '--demo-radius': `var(--nota-radius-${radius})`,
                '--demo-shadow': elevation === 'none' ? 'none' : `var(--nota-shadow-${elevation})`,
              } as CSSProperties}
            >
              <p>{label}</p>
              <code className={styles.token}>radius-{radius}</code>
            </div>
          ))}
        </div>
      </section>
    </Sheet>
  ),
};
