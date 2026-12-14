import { useId, type ReactNode } from 'react';
import styles from './SettingsCard.module.css';

/** Props of a settings card. */
export interface SettingsCardProps {
  /** Heading of the card, e.g. "Mi cuenta". */
  title: string;
  /** Rows or content of the card; consecutive children are split by a line. */
  children: ReactNode;
}

/**
 * One card of the Configuración page: a heading over its rows.
 *
 * @remarks
 * A `section` named by its heading, so screen readers list each card as a
 * region ("Mi cuenta", "Accesibilidad"...).
 *
 * @param props - Card properties.
 */
export function SettingsCard({ title, children }: SettingsCardProps) {
  const headingId = useId();
  return (
    <section className={styles.card} aria-labelledby={headingId}>
      <h2 id={headingId} className={styles.title}>
        {title}
      </h2>
      <div className={styles.body}>{children}</div>
    </section>
  );
}
