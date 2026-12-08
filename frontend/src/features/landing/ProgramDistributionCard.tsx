import { messages } from '../../shared/i18n/messages';
import styles from './ProgramDistributionCard.module.css';

const t = messages.landing.distribution;

/** Example split of a program, shown as colored bars and a legend. */
const SEGMENTS = [
  { label: t.strength, percent: 50, colorClass: styles.strength },
  { label: t.cardio, percent: 30, colorClass: styles.cardio },
  { label: t.flexibility, percent: 20, colorClass: styles.flexibility },
] as const;

/**
 * Small floating card over the hero carousel with an example of how a program
 * splits its training (strength, cardio, flexibility).
 *
 * @remarks
 * It is illustrative content of the landing page, not data from the backend.
 * Each bar grows in proportion to its percentage, and the legend shows the
 * percentage in the bar's color followed by its name ("50% Fuerza").
 */
export function ProgramDistributionCard() {
  return (
    <figure className={styles.card}>
      <figcaption className={styles.title}>{t.title}</figcaption>
      <div className={styles.bars} aria-hidden="true">
        {SEGMENTS.map((segment) => (
          <span
            key={segment.label}
            className={`${styles.bar} ${segment.colorClass}`}
            style={{ flexGrow: segment.percent }}
          />
        ))}
      </div>
      <ul className={styles.legend}>
        {SEGMENTS.map((segment) => (
          <li key={segment.label}>
            <span className={`${styles.percent} ${segment.colorClass}`}>
              {t.percent(segment.percent)}
            </span>{' '}
            {segment.label}
          </li>
        ))}
      </ul>
    </figure>
  );
}
