import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import buttonStyles from './Button.module.css';
import type { ButtonVariant } from './Button';
import styles from './ButtonLink.module.css';

/** Props of the button-looking link. */
export interface ButtonLinkProps {
  /** Page the link opens. */
  to: string;
  /** Same variants as `Button`. */
  variant?: ButtonVariant;
  /** Accessible name when the visible text repeats on the page, e.g. "Ver rutina #1002". */
  'aria-label'?: string | undefined;
  /** Visible text. */
  children: ReactNode;
}

/**
 * A link to another page that looks like a `Button`.
 *
 * @remarks
 * For navigation next to real buttons, e.g. "Ver rutina" beside "Auditar
 * rutina": it stays a link (opens in a new tab, announced as a link) instead
 * of a button that calls `navigate`. It reuses the `Button` styles and undoes
 * the global link hover (blue and underlined).
 *
 * @param props - Link properties.
 */
export function ButtonLink({
  to,
  variant = 'primary',
  'aria-label': ariaLabel,
  children,
}: ButtonLinkProps) {
  const className = [buttonStyles.button, buttonStyles[variant], styles.link, styles[variant]].join(
    ' ',
  );
  return (
    <Link to={to} className={className} aria-label={ariaLabel}>
      {children}
    </Link>
  );
}
