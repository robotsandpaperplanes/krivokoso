import type { ReactNode } from 'react';
import styles from './Foundation.module.css';

export function Sheet({ title, summary, children }: {
  title: string;
  summary: string;
  children: ReactNode;
}) {
  return (
    <section className={styles.sheet}>
      <header className={styles.header}>
        <h1 className={styles.title}>{title}</h1>
        <p>{summary}</p>
      </header>
      {children}
    </section>
  );
}
