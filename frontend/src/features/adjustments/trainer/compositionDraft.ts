/**
 * Editable copy of a routine composition and the pure operations on it.
 *
 * @remarks
 * Inputs hold text while the trainer types ("" or "1" on the way to "12"), so
 * the editor works with string values and converts them to numbers only after
 * validation. Keeping this logic out of the components makes it easy to test.
 */
import { messages } from '../../../shared/i18n/messages';
import type { CompositionEntry } from '../api/types';

const t = messages.adjustments.compositionEditor;

/** One exercise of the composition being edited. */
export interface CompositionDraftRow {
  /** Exercise identifier (unique within the composition). */
  exerciseId: string;
  /** Exercise display name. */
  exerciseName: string;
  /** Sets, as typed. */
  sets: string;
  /** Repetitions, as typed. */
  repetitions: string;
  /** Rest in seconds, as typed. */
  restSeconds: string;
}

/** Editable numeric fields of a row. */
export type CompositionDraftField = 'sets' | 'repetitions' | 'restSeconds';

/** Field errors of one row. */
export type CompositionRowErrors = Partial<Record<CompositionDraftField, string>>;

/** Field errors of the whole composition, keyed by exercise id (stable when rows move). */
export type CompositionErrors = Readonly<Record<string, CompositionRowErrors>>;

/** Converts a composition into editable rows. */
export function toDraft(entries: readonly CompositionEntry[]): CompositionDraftRow[] {
  return entries.map((item) => ({
    exerciseId: item.exerciseId,
    exerciseName: item.exerciseName,
    sets: String(item.sets),
    repetitions: String(item.repetitions),
    restSeconds: String(item.restSeconds),
  }));
}

/** Returns the integer typed in `value` if it is at least `min`, or `undefined`. */
function parseInteger(value: string, min: number): number | undefined {
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) return undefined;
  const parsed = Number(trimmed);
  return parsed >= min ? parsed : undefined;
}

/**
 * Validates every row against the `contains` checks.
 *
 * @remarks
 * Sets and repetitions must be integers greater than zero; rest an integer
 * of zero or more seconds.
 *
 * @param rows - Rows to validate.
 * @returns Errors by exercise id; empty when everything is valid.
 */
export function validateDraft(rows: readonly CompositionDraftRow[]): CompositionErrors {
  const errors: Record<string, CompositionRowErrors> = {};
  for (const row of rows) {
    const rowErrors: CompositionRowErrors = {};
    if (parseInteger(row.sets, 1) === undefined) rowErrors.sets = t.positiveRequired;
    if (parseInteger(row.repetitions, 1) === undefined) {
      rowErrors.repetitions = t.positiveRequired;
    }
    if (parseInteger(row.restSeconds, 0) === undefined) rowErrors.restSeconds = t.restInvalid;
    if (Object.keys(rowErrors).length > 0) errors[row.exerciseId] = rowErrors;
  }
  return errors;
}

/**
 * Converts validated rows back into a composition, in their current order.
 *
 * @remarks
 * Call it only after {@link validateDraft} returned no errors.
 */
export function fromDraft(rows: readonly CompositionDraftRow[]): CompositionEntry[] {
  return rows.map((row) => ({
    exerciseId: row.exerciseId,
    exerciseName: row.exerciseName,
    sets: Number(row.sets.trim()),
    repetitions: Number(row.repetitions.trim()),
    restSeconds: Number(row.restSeconds.trim()),
  }));
}

/** Returns a copy with one field of one row changed. */
export function updateRow(
  rows: readonly CompositionDraftRow[],
  index: number,
  field: CompositionDraftField,
  value: string,
): CompositionDraftRow[] {
  return rows.map((row, position) => (position === index ? { ...row, [field]: value } : row));
}

/** Returns a copy with the row at `index` swapped with its neighbor (`-1` up, `1` down). */
export function moveRow(
  rows: readonly CompositionDraftRow[],
  index: number,
  offset: -1 | 1,
): CompositionDraftRow[] {
  const target = index + offset;
  const current = rows[index];
  const neighbor = rows[target];
  if (current === undefined || neighbor === undefined) return [...rows];
  const next = [...rows];
  next[index] = neighbor;
  next[target] = current;
  return next;
}

/** Returns a copy without the row at `index`. */
export function removeRow(
  rows: readonly CompositionDraftRow[],
  index: number,
): CompositionDraftRow[] {
  return rows.filter((_, position) => position !== index);
}
