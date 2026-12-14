import type { ReactNode } from 'react';
import { RoutineStatusBadge } from '../../../shared/components/badges/RoutineStatusBadge';
import type { RoutineStatus } from '../../../shared/types/routine';
import styles from './RoutineHero.module.css';

/** One fact under the title, with its icon. */
export interface RoutineHeroFact {
  icon: ReactNode;
  text: string;
}

/** Props of the routine header card. */
export interface RoutineHeroProps {
  /** Small purple text above the title, e.g. the program name. */
  eyebrow: string;
  title: string;
  status: RoutineStatus;
  /** Facts in gray under the title, e.g. creator and dates. */
  facts: readonly RoutineHeroFact[];
  /** Extra content at the bottom, e.g. links to replaced routines. */
  children?: ReactNode;
}

/**
 * Header card of a routine page: eyebrow, title with status badge, and facts.
 *
 * @remarks
 * Shared by the trainer's routine detail and the client's active routine so
 * both pages open the same way.
 *
 * @param props - Header content.
 */
export function RoutineHero({ eyebrow, title, status, facts, children }: RoutineHeroProps) {
  return (
    <header className={styles.hero}>
      <p className={styles.eyebrow}>{eyebrow}</p>
      <div className={styles.titleRow}>
        <h1 className={styles.title}>{title}</h1>
        <RoutineStatusBadge status={status} />
      </div>
      {facts.length > 0 && (
        <p className={styles.facts}>
          {facts.map((fact) => (
            <span key={fact.text} className={styles.fact}>
              <span className={styles.factIcon} aria-hidden="true">
                {fact.icon}
              </span>
              {fact.text}
            </span>
          ))}
        </p>
      )}
      {children}
    </header>
  );
}
