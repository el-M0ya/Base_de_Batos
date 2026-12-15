import { useId, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react';
import { TextField } from '../../../shared/components/forms/TextField';
import { messages } from '../../../shared/i18n/messages';
import {
  moveRow,
  removeRow,
  updateRow,
  type CompositionDraftField,
  type CompositionDraftRow,
  type CompositionErrors,
} from './compositionDraft';
import styles from './CompositionEditor.module.css';

const t = messages.adjustments.compositionEditor;

/** Props of the composition editor. */
export interface CompositionEditorProps {
  /** Rows being edited, in execution order. */
  rows: readonly CompositionDraftRow[];
  /** Called with the new rows after every change. */
  onChange: (rows: CompositionDraftRow[]) => void;
  /** Field errors by exercise id, shown under each input. */
  errors?: CompositionErrors | undefined;
  /** Disables every control while the form is being submitted. */
  disabled?: boolean | undefined;
}

/** Props of a row action button. */
interface RowActionProps {
  /** Accessible name and tooltip, which name the exercise. */
  label: string;
  /** Decorative icon. */
  icon: ReactNode;
  /** Runs the action. */
  onClick: () => void;
  /** Whether the action is unavailable. */
  disabled: boolean;
  /** Extra class (e.g. the destructive color of "remove"). */
  className?: string | undefined;
}

/**
 * Small icon-only button for the row actions.
 *
 * @remarks
 * The shared `Button` always shows a text label, which would make every row
 * three buttons wide; like the close button of `Modal`, this one is
 * icon-only with an `aria-label` from `messages.ts`.
 */
function RowAction({ label, icon, onClick, disabled, className }: RowActionProps) {
  return (
    <button
      type="button"
      className={[styles.action, className].filter(Boolean).join(' ')}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
    >
      <span aria-hidden="true">{icon}</span>
    </button>
  );
}

/**
 * Editor of the adjusted routine's composition.
 *
 * @remarks
 * Controlled component: the parent owns the rows. Each exercise can be moved
 * up or down, removed (except the last one, since a routine needs at least
 * one exercise) and have its sets, repetitions and rest changed. It cannot
 * add exercises: an adjustment starts from the original routine.
 *
 * @param props - Editor properties.
 */
export function CompositionEditor({
  rows,
  onChange,
  errors = {},
  disabled = false,
}: CompositionEditorProps) {
  const legendId = useId();

  /** Changes one numeric field of one row. */
  function change(index: number, field: CompositionDraftField, value: string) {
    onChange(updateRow(rows, index, field, value));
  }

  return (
    <section className={styles.editor} aria-labelledby={legendId}>
      <h3 id={legendId} className={styles.legend}>
        {t.legend}
      </h3>
      <p className={styles.hint}>{t.hint}</p>

      <ol className={styles.list}>
        {rows.map((row, index) => {
          const titleId = `${legendId}-${row.exerciseId}`;
          const rowErrors = errors[row.exerciseId] ?? {};
          return (
            // The key is the exercise id, so React keeps each row (and focus) when it moves.
            <li key={row.exerciseId} className={styles.row} role="group" aria-labelledby={titleId}>
              <div className={styles.rowHeader}>
                <p id={titleId} className={styles.exercise}>
                  {t.exerciseTitle(index + 1, row.exerciseName)}
                </p>
                <div className={styles.actions}>
                  <RowAction
                    label={t.moveUp(row.exerciseName)}
                    icon={<ArrowUp size={16} />}
                    onClick={() => onChange(moveRow(rows, index, -1))}
                    disabled={disabled || index === 0}
                  />
                  <RowAction
                    label={t.moveDown(row.exerciseName)}
                    icon={<ArrowDown size={16} />}
                    onClick={() => onChange(moveRow(rows, index, 1))}
                    disabled={disabled || index === rows.length - 1}
                  />
                  <RowAction
                    label={t.remove(row.exerciseName)}
                    icon={<Trash2 size={16} />}
                    onClick={() => onChange(removeRow(rows, index))}
                    disabled={disabled || rows.length === 1}
                    className={styles.remove}
                  />
                </div>
              </div>
              <div className={styles.fields}>
                <TextField
                  label={t.setsLabel}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  step={1}
                  value={row.sets}
                  onChange={(event) => change(index, 'sets', event.target.value)}
                  error={rowErrors.sets}
                  disabled={disabled}
                />
                <TextField
                  label={t.repetitionsLabel}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  step={1}
                  value={row.repetitions}
                  onChange={(event) => change(index, 'repetitions', event.target.value)}
                  error={rowErrors.repetitions}
                  disabled={disabled}
                />
                <TextField
                  label={t.restLabel}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  value={row.restSeconds}
                  onChange={(event) => change(index, 'restSeconds', event.target.value)}
                  error={rowErrors.restSeconds}
                  disabled={disabled}
                />
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
