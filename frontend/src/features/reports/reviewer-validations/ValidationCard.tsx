import { ChevronDown, CircleCheck, CircleX } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useState } from 'react';
import { Badge } from '../../../shared/components/badges/Badge';
import { RoundIcon } from '../../../shared/components/identity/RoundIcon';
import { messages } from '../../../shared/i18n/messages';
import type { Rep03Result } from '../api/types';
import {
  translateRep03Decision,
  getDecisionTone,
  getDecisionIcon,
  formatValidationDate,
  getRoutineName,
} from './reviewerValidationsData';
import styles from './ValidationCard.module.css';

const t = messages.reports.rep03;

/** Props for the validation card. */
export interface ValidationCardProps {
  /** The validation row data. */
  row: Rep03Result;
}

/**
 * One validation decision card.
 *
 * @remarks
 * Hover-style surface (like the routine cards): cursor pointer, subtle
 * background lift on hover. Shows: leading icon (check/X), routine name,
 * validation date, decision badge, observations (or "Sin observaciones").
 * Long observations are clamped to 4 lines with a "Ver más" toggle.
 * The whole card is a link to the routine detail page.
 *
 * @param props - Card properties.
 */
export function ValidationCard({ row }: ValidationCardProps) {
  const [expanded, setExpanded] = useState(false);
  const decisionLabel = translateRep03Decision(row.decision);
  const tone = getDecisionTone(row.decision);
  const iconName = getDecisionIcon(row.decision);

  const showObservations = row.observations !== null && row.observations !== '';
  const observationsText: string = showObservations
    ? (row.observations ?? t.noObservations)
    : t.noObservations;
  const isLong = observationsText.length > 120; // approximate threshold for 4 lines

  return (
    <Link to={`/routines/${row.idRoutine}`} className={styles.card}>
      <div className={styles.cardInner}>
        <RoundIcon
          icon={iconName === 'check' ? CircleCheck : CircleX}
          size="medium"
          color={tone === 'success' ? 'var(--color-success)' : 'var(--color-error)'}
        />
        <div className={styles.content}>
          <div className={styles.header}>
            <span className={styles.title}>{getRoutineName(row)}</span>
          </div>
          <p className={styles.date}>{formatValidationDate(row.validationDate)}</p>
          <div className={styles.observations}>
            <div className={styles.quoteWrapper}>
              <p className={`${styles.quote} ${expanded || !isLong ? '' : styles.clamped}`}>
                {showObservations ? (
                  observationsText
                ) : (
                  <span className={styles.noObservations}>{t.noObservations}</span>
                )}
              </p>
            </div>
            {isLong && (
              <button
                type="button"
                className={styles.toggle}
                onClick={() => setExpanded(!expanded)}
                aria-expanded={expanded}
                aria-controls="obs-text"
              >
                {expanded ? t.toggleLess : t.toggleMore}
                <ChevronDown
                  size={14}
                  aria-hidden="true"
                  style={{ transform: expanded ? 'rotate(180deg)' : 'none' }}
                />
              </button>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
