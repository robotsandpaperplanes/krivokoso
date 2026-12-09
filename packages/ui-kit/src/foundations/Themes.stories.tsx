import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '../primitives/index';
import { Sheet } from './Sheet';
import styles from './Foundation.module.css';

const meta = {
  title: '01 — Foundations/Themes',
  id: 'foundations-themes',
  parameters: {
    docs: { description: { component: 'Nota dark is the primary theme. The provisional light surface mapping uses the same component and visual material contracts.' } },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: (_, { globals }) => {
    const isRu = globals.language === 'ru';
    const isLight = globals.theme === 'light';
    return (
      <Sheet
        title={isRu ? 'Темы Nota' : 'Nota themes'}
        summary={isRu
          ? 'Выберите тему на панели инструментов. Цвета поверхности изменятся, а материалы кнопок сохранятся.'
          : 'Change the preview theme from the toolbar. Surface colors change while button materials retain their character.'}
      >
        <section className={styles.panel}>
          <h2 className={styles.heading}>
            {isLight ? (isRu ? 'Светлая тема' : 'Nota light') : (isRu ? 'Тёмная тема' : 'Nota dark')}
          </h2>
          <div className={styles.actions}>
            <Button label={isRu ? 'Слушать' : 'Listen'} icon="play" tone="amber" />
            <Button label="Try again" icon="reset" tone="dark" />
            <Button label={isRu ? 'Далее' : 'Next'} icon="arrow" />
          </div>
          <div>
            <p className={styles.result}>{isRu ? '✓ Верно. Аккорд собран.' : '✓ Correct. The chord is complete.'}</p>
            <p className={styles.retry}>{isRu ? '↺ Попробуйте ещё раз.' : '↺ Try another note.'}</p>
          </div>
        </section>
      </Sheet>
    );
  },
};
