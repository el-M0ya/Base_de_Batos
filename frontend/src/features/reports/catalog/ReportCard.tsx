import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '../../../shared/components/badges/Badge';
import { messages } from '../../../shared/i18n/messages';
import { reportPath, type ReportDefinition } from '../components/reportsRegistry';
import styles from './ReportCard.module.css';

const t = messages.reports;

/** Props of a report card. */
export interface ReportCardProps {
  /** Report to show. */
  report: ReportDefinition;
}

/**
 * Card of one report in the catalog: icon, title and description.
 *
 * @remarks
 * An available report is a link as a whole and lifts on hover, like the
 * routine cards; a coming-soon report is a plain, dimmed card with a badge.
 */
export function ReportCard({ report }: ReportCardProps) {
  const Icon = report.icon;
  const titleId = `${report.id}-title`;
  const isAvailable = report.status === 'available';

  const content = (
    <>
      <div className={styles.top}>
        <span className={styles.icon} aria-hidden="true">
          <Icon size={32} strokeWidth={1.75} />
        </span>
        {isAvailable ? (
          <ChevronRight size={20} className={styles.chevron} aria-hidden="true" />
        ) : (
          <Badge tone="neutral" compact>
            {t.status.comingSoon}
          </Badge>
        )}
      </div>
      <h2 id={titleId} className={styles.title}>
        {report.title}
      </h2>
      <p className={styles.description}>{report.description}</p>
    </>
  );

  return (
    <article className={styles.item} aria-labelledby={titleId}>
      {isAvailable ? (
        <Link to={reportPath(report)} className={styles.card}>
          {content}
        </Link>
      ) : (
        <div className={`${styles.card} ${styles.disabled}`}>{content}</div>
      )}
    </article>
  );
}
