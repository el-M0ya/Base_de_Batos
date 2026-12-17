import { X } from 'lucide-react';
import { SelectField } from '../../../shared/components/forms/SelectField';
import { messages } from '../../../shared/i18n/messages';
import { MAX_SELECTED_PROGRAMS } from './programDistributionData';
import styles from './ProgramPicker.module.css';

const t = messages.reports.programDistribution;

/** A program the user can compare. */
export interface PickerProgram {
  id: number;
  name: string;
}

/** Props of the program picker. */
export interface ProgramPickerProps {
  /** Every program, sorted by name. */
  programs: readonly PickerProgram[];
  /** Programs being compared, in the order they were added. */
  selected: readonly number[];
  /** Whether the program list is still loading (the bar stays, disabled). */
  isLoading: boolean;
  onAdd: (programId: number) => void;
  onRemove: (programId: number) => void;
}

/**
 * Filter bar of REP-05: one green chip per compared program, each with a
 * remove button, and a select to add another one (up to four).
 *
 * @remarks
 * It replaces a chip per program: with dozens of programs the old chips
 * filled the screen. The select is reset after every pick.
 */
export function ProgramPicker({
  programs,
  selected,
  isLoading,
  onAdd,
  onRemove,
}: ProgramPickerProps) {
  const names = new Map(programs.map((program) => [program.id, program.name]));
  const remaining = programs.filter((program) => !selected.includes(program.id));
  const isFull = selected.length >= MAX_SELECTED_PROGRAMS;

  let placeholder: string = t.addProgramPlaceholder;
  if (isLoading) placeholder = t.loadingPrograms;
  else if (isFull) placeholder = t.maxReached(MAX_SELECTED_PROGRAMS);
  else if (remaining.length === 0) placeholder = t.noMorePrograms;

  return (
    <fieldset className={styles.picker}>
      <legend className={styles.legend}>{t.pickerLegend}</legend>
      <div className={styles.row}>
        {selected.length > 0 && (
          <ul className={styles.chips}>
            {selected.map((id) => {
              const name = names.get(id) ?? '';
              return (
                <li key={id} className={styles.chip}>
                  <span className={styles.chipName}>{name}</span>
                  <button
                    type="button"
                    className={styles.remove}
                    aria-label={t.removeProgram(name)}
                    onClick={() => onRemove(id)}
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <div className={styles.add}>
          <SelectField
            label={t.addProgram}
            options={remaining.map((program) => ({
              value: String(program.id),
              label: program.name,
            }))}
            value=""
            placeholder={placeholder}
            hint={t.pickerHint(MAX_SELECTED_PROGRAMS)}
            disabled={isLoading || isFull || remaining.length === 0}
            onChange={(event) => {
              if (event.target.value !== '') onAdd(Number(event.target.value));
            }}
          />
        </div>
      </div>
    </fieldset>
  );
}
