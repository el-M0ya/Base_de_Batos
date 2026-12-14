import { useId } from 'react';
import styles from './ChoiceChips.module.css';

/** One chip of the single-choice filter. */
export interface ChoiceChipOption {
  /** Value kept in the selection. */
  value: string;
  /** Text the user sees. */
  label: string;
  /** Optional number of items behind the chip, shown at its end. */
  count?: number;
}

/** Props of the single-choice chip filter. */
export interface ChoiceChipsProps {
  /** Group name; visually hidden when `hideLegend` is set, but always read aloud. */
  legend: string;
  /** Hides the legend on screen when the chips explain themselves. */
  hideLegend?: boolean;
  /** Chips, in display order. */
  options: readonly ChoiceChipOption[];
  /** Value of the selected chip. */
  value: string;
  /** Receives the value of the chip the user picks. */
  onChange: (value: string) => void;
}

/**
 * Single-choice filter drawn as pills; the selected one is filled violet.
 *
 * @remarks
 * Each chip is a real radio button inside its label, so arrow keys and screen
 * readers work without extra ARIA. For multi-select filters, the reports use
 * their own checkbox chips.
 */
export function ChoiceChips({
  legend,
  hideLegend = false,
  options,
  value,
  onChange,
}: ChoiceChipsProps) {
  const name = useId();

  return (
    <fieldset className={styles.group}>
      <legend className={hideLegend ? styles.hiddenLegend : styles.legend}>{legend}</legend>
      <div className={styles.chips}>
        {options.map((option) => {
          const isOn = option.value === value;
          return (
            <label key={option.value} className={`${styles.chip} ${isOn ? styles.on : ''}`}>
              <input
                type="radio"
                className={styles.input}
                name={name}
                value={option.value}
                checked={isOn}
                onChange={() => onChange(option.value)}
              />
              {option.label}
              {/* The space keeps "Todas 5" apart for screen readers; flex does not draw it. */}
              {option.count !== undefined && (
                <>
                  {' '}
                  <span className={styles.count}>{option.count}</span>
                </>
              )}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
