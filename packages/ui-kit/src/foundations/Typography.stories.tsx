import type { Meta, StoryObj } from '@storybook/react-vite';
import dmSansNotice from '../../../../ui/src/course-fonts-LICENSE.txt?url';
import loraNotice from '../../../../ui/src/fonts/lora-OFL.txt?url';
import musicNotice from '../../../../ui/src/fonts/noto-music-OFL.txt?url';
import { Sheet } from './Sheet';
import styles from './Foundation.module.css';

const meta = {
  title: '01 — Foundations/Typography',
  id: 'foundations-typography',
  parameters: {
    docs: { description: { component: 'Lora covers Latin and Cyrillic headings. Bundled DM Sans is Latin-only and Cyrillic body copy uses the platform fallback. The restricted Noto Music face supplies the notation sample.' } },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <Sheet title="Typography" summary="Lora headings, DM Sans body copy, monospaced readouts, and bundled musical symbols.">
      <div className={styles.grid}>
        <section className={styles.panel} lang="en">
          <h2 className={styles.heading}>A chord in the making</h2>
          <p className={styles.body} data-font-sample="latin-body">Play a note, then listen to how the next note changes the distance.</p>
          <p className={styles.label}>Interval distance</p>
          <p className={styles.caption}>Seven semitones</p>
        </section>
        <section className={styles.panel} lang="ru">
          <h2 className={styles.heading} data-font-sample="cyrillic-heading">Расстояние между нотами</h2>
          <p className={styles.body} data-font-sample="cyrillic-body">Сыграйте ноту и послушайте, как меняется звучание. Всё зависит от расстояния.</p>
          <p className={styles.label}>Чистая квинта</p>
          <p className={styles.caption}>Семь полутонов</p>
        </section>
        <section className={styles.panel}>
          <h2 className={styles.heading}>Musical notation</h2>
          <p className={styles.value}>092 BPM · 03 / 12</p>
          <p className={styles.music} data-font-sample="music" aria-label="Quarter note, eighth note, beamed eighth notes, flat, sharp">♩ ♪ ♫ ♭ ♯</p>
          <p className={styles.value}>C4 · E♭4 · G4</p>
        </section>
      </div>
      <p className={styles.caption}>
        Font notices: <a href={loraNotice} download>Lora</a>, <a href={dmSansNotice} download>DM Sans</a>, and <a href={musicNotice} download>Noto Music</a>.
      </p>
    </Sheet>
  ),
};
