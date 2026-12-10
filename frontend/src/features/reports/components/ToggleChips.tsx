import { Check } from 'lucide-react';
import styles from './ToggleChips.module.css';

/** One chip of the filter. */
export interface ToggleChipOption {
  /** Identifier kept in the selection. */
  id: number;
  /** Text the user sees. */
  label: string;
}

/** Props of the chip filter. */
export interface ToggleChipsProps {
  /** Visible group name (e.g. "Programas a comparar"). */
  legend: string;
  /** Chips, in display order. */
  options: readonly ToggleChipOption[];
  /** Identifiers currently turned on. */
  selected: ReadonlySet<number>;
  /** Receives the new selection after a chip is toggled. */
  onChange: (selected: Set<number>) => void;
}

/**
 * Multi-select filter drawn as pills: green and checked when on, outlined when off.
 *
 * @remarks
 * Each chip is a real checkbox inside its label, so keyboard (Tab + Space) and
 * screen readers work without extra ARIA.
 */
export function ToggleChips({ legend, options, selected, onChange }: ToggleChipsProps) {
  function toggle(id: number) {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onChange(next);
  }

  return (
    <fieldset className={styles.group}>
      <legend className={styles.legend}>{legend}</legend>
      <div className={styles.chips}>
        {options.map((option) => {
          const isOn = selected.has(option.id);
          return (
            <label key={option.id} className={`${styles.chip} ${isOn ? styles.on : ''}`}>
              <input
                type="checkbox"
                className={styles.input}
                checked={isOn}
                onChange={() => toggle(option.id)}
              />
              {isOn && <Check size={14} aria-hidden="true" />}
              {option.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
