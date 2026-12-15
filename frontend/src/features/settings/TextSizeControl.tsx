import { useId } from 'react';
import { messages } from '../../shared/i18n/messages';
import type { TextSize } from '../../shared/preferences/preferences';
import styles from './TextSizeControl.module.css';

/** Options in display order. */
const TEXT_SIZES: readonly TextSize[] = ['normal', 'large'];

/** Props of the text size control. */
export interface TextSizeControlProps {
  /** Selected size. */
  value: TextSize;
  /** Called with the size the user picks. */
  onChange: (textSize: TextSize) => void;
  /** Id of the visible label ("Tamaño del texto"). */
  labelledBy: string;
  /** Stretches both options over the whole width (phones). */
  fullWidth?: boolean | undefined;
}

/**
 * Segmented control "Normal | Grande".
 *
 * @remarks
 * Built on native radio buttons, hidden behind their labels: the browser
 * handles the arrow keys and screen readers announce "radio, 1 of 2". The
 * group is named by the row label through `aria-labelledby`.
 *
 * @param props - Control properties.
 */
export function TextSizeControl({
  value,
  onChange,
  labelledBy,
  fullWidth = false,
}: TextSizeControlProps) {
  const name = useId();
  return (
    <div
      role="radiogroup"
      aria-labelledby={labelledBy}
      className={fullWidth ? `${styles.group} ${styles.fullWidth}` : styles.group}
    >
      {TEXT_SIZES.map((option) => (
        <label
          key={option}
          className={option === value ? `${styles.segment} ${styles.selected}` : styles.segment}
        >
          <input
            type="radio"
            className={styles.input}
            name={name}
            value={option}
            checked={option === value}
            onChange={() => onChange(option)}
          />
          {messages.settings.accessibility.textSizes[option]}
        </label>
      ))}
    </div>
  );
}
