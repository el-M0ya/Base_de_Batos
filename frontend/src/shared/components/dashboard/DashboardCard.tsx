import { useId, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CircleAlert, RotateCw } from 'lucide-react';
import { messages } from '../../i18n/messages';
import styles from './DashboardCard.module.css';

/** What the card is showing: a placeholder, an error, or its content. */
export type DashboardCardStatus = 'loading' | 'error' | 'ready';

/** Props of the dashboard card. */
export interface DashboardCardProps {
  /** Card title, e.g. "Rutinas por revisar". */
  title: string;
  /** Icon shown beside the title. */
  icon: ReactNode;
  /** Loading placeholder, error with "Reintentar", or the content (`children`). */
  status: DashboardCardStatus;
  /** Called by "Reintentar" in the error state, usually the query's `refetch`. */
  onRetry?: () => void;
  /** Optional link at the bottom, shown only with the content. */
  link?: { to: string; label: string } | undefined;
  /**
   * CSS color of the card: tints the icon square and the soft glow at the top,
   * e.g. `var(--color-warning)`. Defaults to the primary violet.
   */
  accent?: string | undefined;
  /** Makes the card span two columns of the dashboard grid on wide screens. */
  wide?: boolean;
  /** Stronger violet glow, for the card that matters most on the page. */
  highlight?: boolean;
  /** Content shown when `status` is `ready` (including its own empty state). */
  children?: ReactNode;
}

/**
 * Frame shared by the dashboard cards: title with a tinted icon, and the
 * loading, error and content states.
 *
 * @remarks
 * Each card loads its own data, so one failing request only affects its own
 * card. The card decides what "empty" means and renders it as content.
 *
 * @example
 * ```tsx
 * <DashboardCard
 *   title="Rutinas por revisar"
 *   icon={<ClipboardCheck />}
 *   accent="var(--color-info)"
 *   status={dashboardCardStatus(query)}
 *   onRetry={() => void query.refetch()}
 *   link={{ to: '/routines/review', label: 'Ir a Revisión de rutinas' }}
 * >
 *   …
 * </DashboardCard>
 * ```
 */
export function DashboardCard({
  title,
  icon,
  status,
  onRetry,
  link,
  accent,
  wide = false,
  highlight = false,
  children,
}: DashboardCardProps) {
  const titleId = useId();
  const className = [styles.card, wide ? styles.wide : '', highlight ? styles.highlight : '']
    .filter(Boolean)
    .join(' ');
  const style = accent === undefined ? undefined : ({ '--card-accent': accent } as CSSProperties);

  return (
    <article
      className={className}
      style={style}
      aria-labelledby={titleId}
      aria-busy={status === 'loading' || undefined}
    >
      <header className={styles.header}>
        <span className={styles.icon} aria-hidden="true">
          {icon}
        </span>
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
      </header>

      {status === 'loading' && <LoadingPlaceholder />}

      {status === 'error' && (
        <div className={styles.error} role="alert">
          <CircleAlert size={28} aria-hidden="true" />
          <p>{messages.dashboard.card.loadError}</p>
          {onRetry !== undefined && (
            <button type="button" className={styles.retry} onClick={onRetry}>
              <RotateCw size={16} aria-hidden="true" />
              {messages.states.retry}
            </button>
          )}
        </div>
      )}

      {status === 'ready' && (
        <>
          <div className={styles.content}>{children}</div>
          {link !== undefined && (
            <footer className={styles.footer}>
              <Link to={link.to} className={styles.link}>
                {link.label}
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </footer>
          )}
        </>
      )}
    </article>
  );
}

/** Shimmering bars in place of the content, plus a text for screen readers. */
function LoadingPlaceholder() {
  return (
    <div className={styles.loading} role="status">
      <span className={`${styles.bar} ${styles.barTall}`} aria-hidden="true" />
      <span className={styles.bar} aria-hidden="true" />
      <span className={`${styles.bar} ${styles.barShort}`} aria-hidden="true" />
      <span className={styles.visuallyHidden}>{messages.states.loading}</span>
    </div>
  );
}
