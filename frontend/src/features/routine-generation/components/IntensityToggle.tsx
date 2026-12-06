import { useId } from 'react';
import { messages } from '../../../shared/i18n/messages';
import type { RoutineTargetIntensity } from '../../../shared/types/routine';
import { TARGET_INTENSITIES } from '../generationForm';
import styles from './IntensityToggle.module.css';

const t = messages.routineGeneration;

/** Props of the intensity selector. */
export interface IntensityToggleProps {
  /** Selected intensity. */
  value: RoutineTargetIntensity;
  /** Called with the intensity the trainer picks. */
  onChange: (intensity: RoutineTargetIntensity) => void;
  /** Locks the selector while a routine is being generated. */
  disabled?: boolean;
}

/**
 * Baja / Media / Alta segmented selector.
 *
 * @remarks
 * Built on native radio buttons that are visually hidden, so arrow keys,
 * focus and screen-reader announcements work without custom ARIA; only the
 * labels are styled as buttons.
 *
 * @param props - Intensity selector properties.
 */
export function IntensityToggle({ value, onChange, disabled = false }: IntensityToggleProps) {
  const name = useId();
  return (
    <fieldset className={styles.fieldset} disabled={disabled}>
      <legend className={styles.legend}>{t.form.intensity}</legend>
      <div className={styles.options}>
        {TARGET_INTENSITIES.map((intensity) => (
          <label key={intensity} className={styles.option}>
            <input
              type="radio"
              name={name}
              value={intensity}
              checked={value === intensity}
              onChange={() => onChange(intensity)}
              className={styles.radio}
            />
            <span className={styles.text}>{t.intensities[intensity]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
