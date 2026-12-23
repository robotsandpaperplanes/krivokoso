import type { ReactNode } from 'react';
import styles from './WorkspaceNavigation.module.css';

export interface WorkspaceLink {
  id: string;
  href: string;
  label: string;
}

interface NavigationProps {
  links: readonly WorkspaceLink[];
  currentId?: string;
  label: string;
  homeHref: string;
  backLabel?: string;
  actions?: ReactNode;
}

/** Parent destinations stay real links, including when a lesson points back to its course. */
export function WorkspaceNavigation({ links, currentId, label, homeHref, backLabel, actions }: NavigationProps) {
  return <header className={styles.frame}>
    <div className={styles.header} data-compact={!!backLabel}>
      <a className={styles.wordmark} href={homeHref}>Nota<span aria-hidden="true">.</span></a>
      <nav className={styles.nav} aria-label={label}>
        {links.map(link => {
          const current = link.id === currentId;
          const back = current && backLabel;
          return <a key={link.id} className={styles.destination} href={link.href}
            data-workspace-destination={link.id}
            aria-current={current ? (back ? 'location' : 'page') : undefined}>
            {back && <span className={styles.arrow} aria-hidden="true">←</span>}
            {back || link.label}
          </a>;
        })}
      </nav>
      <div className={styles.actions}>{actions}</div>
    </div>
  </header>;
}
