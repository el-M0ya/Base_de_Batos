import { describe, expect, it } from 'vitest';
import { messages } from '../../../shared/i18n/messages';
import {
  fromDraft,
  moveRow,
  removeRow,
  toDraft,
  updateRow,
  validateDraft,
  type CompositionDraftRow,
} from './compositionDraft';

const t = messages.adjustments.compositionEditor;

const rows: CompositionDraftRow[] = toDraft([
  { exerciseId: 'a', exerciseName: 'Press', sets: 4, repetitions: 10, restSeconds: 90 },
  { exerciseId: 'b', exerciseName: 'Remo', sets: 3, repetitions: 12, restSeconds: 0 },
  { exerciseId: 'c', exerciseName: 'Fondos', sets: 3, repetitions: 8, restSeconds: 60 },
]);

/** Ids of the rows, in order. */
function ids(list: readonly CompositionDraftRow[]): string[] {
  return list.map((row) => row.exerciseId);
}

describe('compositionDraft', () => {
  it('converts a composition to text rows and back', () => {
    expect(rows[0]).toEqual({
      exerciseId: 'a',
      exerciseName: 'Press',
      sets: '4',
      repetitions: '10',
      restSeconds: '90',
    });
    expect(fromDraft(rows)[1]).toEqual({
      exerciseId: 'b',
      exerciseName: 'Remo',
      sets: 3,
      repetitions: 12,
      restSeconds: 0,
    });
  });

  it('moves, removes and updates rows without changing the original array', () => {
    expect(ids(moveRow(rows, 0, 1))).toEqual(['b', 'a', 'c']);
    expect(ids(moveRow(rows, 2, -1))).toEqual(['a', 'c', 'b']);
    expect(ids(moveRow(rows, 0, -1))).toEqual(['a', 'b', 'c']);
    expect(ids(removeRow(rows, 1))).toEqual(['a', 'c']);
    expect(updateRow(rows, 2, 'sets', '5')[2]?.sets).toBe('5');
    expect(ids(rows)).toEqual(['a', 'b', 'c']);
  });

  it('accepts whole numbers: sets and repetitions above zero, rest from zero', () => {
    expect(validateDraft(rows)).toEqual({});
    expect(validateDraft(updateRow(rows, 0, 'sets', ' 2 '))).toEqual({});
  });

  it('reports invalid values by exercise id', () => {
    const invalid = updateRow(
      updateRow(updateRow(rows, 1, 'sets', '0'), 1, 'repetitions', '2.5'),
      2,
      'restSeconds',
      '',
    );

    expect(validateDraft(invalid)).toEqual({
      b: { sets: t.positiveRequired, repetitions: t.positiveRequired },
      c: { restSeconds: t.restInvalid },
    });
  });
});
