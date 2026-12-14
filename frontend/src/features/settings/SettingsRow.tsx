import type { ReactNode } from 'react';
import styles from './SettingsRow.module.css';

/** Props of a settings row. */
export interface SettingsRowProps {
  /** Name of the setting, e.g. "Tamaño del texto". */
  label: string;
  /** Id of the label, so the control can point to it with `aria-labelledby`. */
  labelId?: string | undefined;
  /** Optional help text under the label. */
  description?: string | undefined;
  /** Control or value shown beside the label. */
  children: ReactNode;
  /** Puts the control under the label, full width (phones). */
  stacked?: boolean | undefined;
}

/**
 * One row of a settings card: label (and help text) on the left, the control
 * or value on the right; on phones some rows stack them.
 *
 * @param props - Row properties.
 */
export function SettingsRow({
  label,
  labelId,
  description,
  children,
  stacked = false,
}: SettingsRowProps) {
  return (
    <div className={stacked ? `${styles.row} ${styles.stacked}` : styles.row}>
      <div className={styles.text}>
        <span id={labelId} className={styles.label}>
          {label}
        </span>
        {description !== undefined && <span className={styles.description}>{description}</span>}
      </div>
      <div className={styles.control}>{children}</div>
    </div>
  );
}
