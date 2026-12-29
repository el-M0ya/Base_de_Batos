import { useId } from 'react';
import styles from './SegmentedControl.module.css';

/** One option of a {@link SegmentedControl}. */
export interface SegmentedOption<T extends string> {
  /** Value reported when the option is picked. */
  value: T;
  /** Visible text. */
  label: string;
  /** Language of the label when it differs from the page (e.g. "English"). */
  lang?: string | undefined;
}

/** Props of the segmented control. */
export interface SegmentedControlProps<T extends string> {
  /** Options in display order. */
  options: readonly SegmentedOption<T>[];
  /** Selected value. */
  value: T;
  /** Called with the value the user picks. */
  onChange: (value: T) => void;
  /** Id of the visible label (e.g. "Tamaño del texto"). */
  labelledBy: string;
  /** Stretches every option over the whole width (phones). */
  fullWidth?: boolean | undefined;
}

/**
 * Segmented control, e.g. "Normal | Grande" or "Español | English".
 *
 * @remarks
 * Built on native radio buttons, hidden behind their labels: the browser
 * handles the arrow keys and screen readers announce "radio, 1 of 2". The
 * group is named by the row label through `aria-labelledby`.
 *
 * @param props - Control properties.
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  labelledBy,
  fullWidth = false,
}: SegmentedControlProps<T>) {
  const name = useId();
  return (
    <div
      role="radiogroup"
      aria-labelledby={labelledBy}
      className={fullWidth ? `${styles.group} ${styles.fullWidth}` : styles.group}
    >
      {options.map((option) => (
        <label
          key={option.value}
          lang={option.lang}
          className={
            option.value === value ? `${styles.segment} ${styles.selected}` : styles.segment
          }
        >
          <input
            type="radio"
            className={styles.input}
            name={name}
            value={option.value}
            checked={option.value === value}
            onChange={() => onChange(option.value)}
          />
          {option.label}
        </label>
      ))}
    </div>
  );
}
