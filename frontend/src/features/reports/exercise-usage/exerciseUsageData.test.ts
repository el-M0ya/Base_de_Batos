import { describe, expect, it } from 'vitest';
import type { Rep02Result } from '../api/types';
import {
  computeExerciseUsage,
  getMuscleGroupDistribution,
  getIntensityDistribution,
  DEFAULT_SORT,
  type ExerciseUsageSort,
  type RankedExerciseUsageRow,
  type PdfExportRow,
} from './exerciseUsageData';

/** Creates a minimal Rep02Result for testing. */
function makeRow(overrides: Partial<Rep02Result> = {}): Rep02Result {
  return {
    idExercise: 1,
    exerciseName: 'Press de banca',
    routineIntensity: 'HIGH',
    idMuscleGroup: 1,
    muscleGroupName: 'Pecho',
    usageCount: 10,
    ...overrides,
  };
}

const sampleRows: Rep02Result[] = [
  // Press de banca - HIGH - Pecho
  makeRow({
    idExercise: 1,
    exerciseName: 'Press de banca plano',
    routineIntensity: 'HIGH',
    idMuscleGroup: 1,
    muscleGroupName: 'Pecho',
    usageCount: 142,
  }),
  // Sentadilla - HIGH - Piernas
  makeRow({
    idExercise: 2,
    exerciseName: 'Sentadilla trasera libre',
    routineIntensity: 'HIGH',
    idMuscleGroup: 2,
    muscleGroupName: 'Piernas',
    usageCount: 128,
  }),
  // Dominadas - HIGH - Espalda
  makeRow({
    idExercise: 3,
    exerciseName: 'Dominadas pronas',
    routineIntensity: 'HIGH',
    idMuscleGroup: 3,
    muscleGroupName: 'Espalda',
    usageCount: 115,
  }),
  // Press de banca - MEDIUM - Pecho
  makeRow({
    idExercise: 1,
    exerciseName: 'Press de banca plano',
    routineIntensity: 'MEDIUM',
    idMuscleGroup: 1,
    muscleGroupName: 'Pecho',
    usageCount: 80,
  }),
  // Sentadilla - LOW - Piernas
  makeRow({
    idExercise: 2,
    exerciseName: 'Sentadilla trasera libre',
    routineIntensity: 'LOW',
    idMuscleGroup: 2,
    muscleGroupName: 'Piernas',
    usageCount: 45,
  }),
  // Curl de bíceps - HIGH - Brazos
  makeRow({
    idExercise: 4,
    exerciseName: 'Curl de bíceps con mancuernas',
    routineIntensity: 'HIGH',
    idMuscleGroup: 4,
    muscleGroupName: 'Brazos',
    usageCount: 60,
  }),
  // Press militar - HIGH - Hombros
  makeRow({
    idExercise: 5,
    exerciseName: 'Press militar',
    routineIntensity: 'HIGH',
    idMuscleGroup: 5,
    muscleGroupName: 'Hombros',
    usageCount: 55,
  }),
  // Remo - MEDIUM - Espalda
  makeRow({
    idExercise: 6,
    exerciseName: 'Remo con barra',
    routineIntensity: 'MEDIUM',
    idMuscleGroup: 3,
    muscleGroupName: 'Espalda',
    usageCount: 70,
  }),
  // Peso muerto - HIGH - Piernas
  makeRow({
    idExercise: 7,
    exerciseName: 'Peso muerto convencional',
    routineIntensity: 'HIGH',
    idMuscleGroup: 2,
    muscleGroupName: 'Piernas',
    usageCount: 90,
  }),
  // Plancha - LOW - Core
  makeRow({
    idExercise: 8,
    exerciseName: 'Plancha abdominal',
    routineIntensity: 'LOW',
    idMuscleGroup: 6,
    muscleGroupName: 'Core',
    usageCount: 30,
  }),
];

describe('exerciseUsageData', () => {
  describe('computeExerciseUsage', () => {
    it('returns ranked rows sorted by usageCount descending by default', () => {
      const result = computeExerciseUsage(sampleRows, 'all', DEFAULT_SORT);

      expect(result.rankedRows).toHaveLength(sampleRows.length);
      const rows = result.rankedRows;
      const row0 = rows[0] as RankedExerciseUsageRow;
      const row1 = rows[1] as RankedExerciseUsageRow;
      expect(row0.rank).toBe(1);
      expect(row0.exerciseName).toBe('Press de banca plano');
      expect(row0.usageCount).toBe(142);
      expect(row1.rank).toBe(2);
      expect(row1.exerciseName).toBe('Sentadilla trasera libre');
      expect(row1.usageCount).toBe(128);
    });

    it('assigns consecutive rank numbers starting from 1', () => {
      const result = computeExerciseUsage(sampleRows, 'all', DEFAULT_SORT);

      result.rankedRows.forEach((row, i) => {
        expect(row.rank).toBe(i + 1);
      });
    });

    it('filters by muscle group when selectedMuscleGroup is not "all"', () => {
      const result = computeExerciseUsage(sampleRows, '1', DEFAULT_SORT); // Pecho = id 1

      expect(result.rankedRows.every((r) => r.idMuscleGroup === 1)).toBe(true);
      expect(result.rankedRows.length).toBe(2); // Press de banca HIGH + MEDIUM
      const rows = result.rankedRows;
      const row0 = rows[0] as RankedExerciseUsageRow;
      const row1 = rows[1] as RankedExerciseUsageRow;
      expect(row0.rank).toBe(1);
      expect(row1.rank).toBe(2);
    });

    it('recalculates ranks after filtering', () => {
      const result = computeExerciseUsage(sampleRows, '2', DEFAULT_SORT); // Piernas = id 2

      expect(result.rankedRows).toHaveLength(3); // Sentadilla HIGH, Sentadilla LOW, Peso muerto
      const rows = result.rankedRows;
      const row0 = rows[0] as RankedExerciseUsageRow;
      const row1 = rows[1] as RankedExerciseUsageRow;
      const row2 = rows[2] as RankedExerciseUsageRow;
      expect(row0.rank).toBe(1);
      expect(row1.rank).toBe(2);
      expect(row2.rank).toBe(3);
    });

    it('sorts by exerciseName ascending when requested (locale-aware)', () => {
      const sort: ExerciseUsageSort = { accessor: 'exerciseName', direction: 'asc' };
      const result = computeExerciseUsage(sampleRows, 'all', sort);

      const names = result.rankedRows.map((r) => r.exerciseName);
      // Intl.Collator with numeric: true sorts locale-aware.
      // "Peso muerto convencional" comes before "Plancha abdominal" in Spanish collation.
      expect(names).toEqual([
        'Curl de bíceps con mancuernas',
        'Dominadas pronas',
        'Peso muerto convencional',
        'Plancha abdominal',
        'Press de banca plano',
        'Press de banca plano',
        'Press militar',
        'Remo con barra',
        'Sentadilla trasera libre',
        'Sentadilla trasera libre',
      ]);
    });

    it('sorts by exerciseName descending when requested', () => {
      const sort: ExerciseUsageSort = { accessor: 'exerciseName', direction: 'desc' };
      const result = computeExerciseUsage(sampleRows, 'all', sort);

      const names = result.rankedRows.map((r) => r.exerciseName);
      expect(names[0] as string).toBe('Sentadilla trasera libre');
    });

    it('sorts by muscleGroupName', () => {
      const sort: ExerciseUsageSort = { accessor: 'muscleGroupName', direction: 'asc' };
      const result = computeExerciseUsage(sampleRows, 'all', sort);

      const groups = result.rankedRows.map((r) => r.muscleGroupName);
      // Alphabetical: Brazos, Core, Espalda, Espalda, Hombros, Pecho, Pecho, Piernas, Piernas, Piernas
      expect(groups[0] as string).toBe('Brazos');
      expect(groups[1] as string).toBe('Core');
    });

    it('sorts by routineIntensity (Baja → Alta = LOW, MEDIUM, HIGH)', () => {
      const sort: ExerciseUsageSort = { accessor: 'routineIntensity', direction: 'asc' };
      const result = computeExerciseUsage(sampleRows, 'all', sort);

      const intensities = result.rankedRows.map((r) => r.routineIntensity);
      // LOW first, then MEDIUM, then HIGH
      expect(intensities[0] as string).toBe('LOW');
      expect(intensities[intensities.length - 1] as string).toBe('HIGH');
    });

    it('sorts by routineIntensity descending (Alta → Baja)', () => {
      const sort: ExerciseUsageSort = { accessor: 'routineIntensity', direction: 'desc' };
      const result = computeExerciseUsage(sampleRows, 'all', sort);

      const intensities = result.rankedRows.map((r) => r.routineIntensity);
      expect(intensities[0] as string).toBe('HIGH');
      expect(intensities[intensities.length - 1] as string).toBe('LOW');
    });

    it('handles empty rows array', () => {
      const result = computeExerciseUsage([], 'all', DEFAULT_SORT);

      expect(result.rankedRows).toEqual([]);
      expect(result.totals.grandTotal).toBe(0);
      expect(result.totals.byIntensity.LOW).toBe(0);
      expect(result.totals.byIntensity.MEDIUM).toBe(0);
      expect(result.totals.byIntensity.HIGH).toBe(0);
      expect(result.muscleGroupChips).toEqual([{ value: 'all', label: 'Todos', count: 0 }]);
      expect(result.pdfRows).toEqual([]);
    });

    it('handles unknown intensity values by treating them as MEDIUM', () => {
      const rowsWithUnknown = [makeRow({ routineIntensity: 'UNKNOWN', usageCount: 50 })];
      const result = computeExerciseUsage(rowsWithUnknown, 'all', DEFAULT_SORT);

      expect(result.totals.byIntensity.MEDIUM).toBe(50);
      expect(result.totals.byIntensity.HIGH).toBe(0);
      expect(result.totals.byIntensity.LOW).toBe(0);
    });
  });

  describe('totals computation', () => {
    it('sums usageCount by intensity correctly', () => {
      const result = computeExerciseUsage(sampleRows, 'all', DEFAULT_SORT);

      // HIGH: 142 + 128 + 115 + 60 + 55 + 90 = 590
      expect(result.totals.byIntensity.HIGH).toBe(590);
      // MEDIUM: 80 + 70 = 150
      expect(result.totals.byIntensity.MEDIUM).toBe(150);
      // LOW: 45 + 30 = 75
      expect(result.totals.byIntensity.LOW).toBe(75);
    });

    it('sums usageCount by muscle group correctly', () => {
      const result = computeExerciseUsage(sampleRows, 'all', DEFAULT_SORT);

      expect(result.totals.byMuscleGroup[1]).toEqual({ name: 'Pecho', count: 222 }); // 142 + 80
      expect(result.totals.byMuscleGroup[2]).toEqual({ name: 'Piernas', count: 263 }); // 128 + 45 + 90
      expect(result.totals.byMuscleGroup[3]).toEqual({ name: 'Espalda', count: 185 }); // 115 + 70
      expect(result.totals.byMuscleGroup[4]).toEqual({ name: 'Brazos', count: 60 });
      expect(result.totals.byMuscleGroup[5]).toEqual({ name: 'Hombros', count: 55 });
      expect(result.totals.byMuscleGroup[6]).toEqual({ name: 'Core', count: 30 });
    });

    it('computes grandTotal correctly', () => {
      const result = computeExerciseUsage(sampleRows, 'all', DEFAULT_SORT);

      // 142 + 128 + 115 + 80 + 45 + 60 + 55 + 70 + 90 + 30 = 815
      expect(result.totals.grandTotal).toBe(815);
    });

    it('recalculates totals when muscle group filter is applied', () => {
      const result = computeExerciseUsage(sampleRows, '1', DEFAULT_SORT); // Pecho only

      expect(result.totals.grandTotal).toBe(222);
      expect(result.totals.byIntensity.HIGH).toBe(142);
      expect(result.totals.byIntensity.MEDIUM).toBe(80);
      expect(result.totals.byIntensity.LOW).toBe(0);
      expect(result.totals.byMuscleGroup).toHaveProperty('1');
      expect(Object.keys(result.totals.byMuscleGroup)).toHaveLength(1);
    });
  });

  describe('percentages computation', () => {
    it('computes intensity percentages as share of grandTotal', () => {
      const result = computeExerciseUsage(sampleRows, 'all', DEFAULT_SORT);

      // HIGH: 590/815 = 72.39% → 72%
      expect(result.percentages.byIntensity.HIGH).toBe(72);
      // MEDIUM: 150/815 = 18.40% → 18%
      expect(result.percentages.byIntensity.MEDIUM).toBe(18);
      // LOW: 75/815 = 9.20% → 9%
      expect(result.percentages.byIntensity.LOW).toBe(9);
    });

    it('computes muscle group percentages as share of grandTotal', () => {
      const result = computeExerciseUsage(sampleRows, 'all', DEFAULT_SORT);

      // Pecho: 222/815 = 27.24% → 27%
      expect(result.percentages.byMuscleGroup[1]).toBe(27);
      // Piernas: 263/815 = 32.27% → 32%
      expect(result.percentages.byMuscleGroup[2]).toBe(32);
      // Espalda: 185/815 = 22.70% → 23%
      expect(result.percentages.byMuscleGroup[3]).toBe(23);
      // Brazos: 60/815 = 7.36% → 7%
      expect(result.percentages.byMuscleGroup[4]).toBe(7);
      // Hombros: 55/815 = 6.75% → 7%
      expect(result.percentages.byMuscleGroup[5]).toBe(7);
      // Core: 30/815 = 3.68% → 4%
      expect(result.percentages.byMuscleGroup[6]).toBe(4);
    });

    it('percentages sum approximately to 100 (rounding)', () => {
      const result = computeExerciseUsage(sampleRows, 'all', DEFAULT_SORT);

      const intensitySum = Object.values(result.percentages.byIntensity).reduce((a, b) => a + b, 0);
      const muscleGroupSum = Object.values(result.percentages.byMuscleGroup).reduce(
        (a, b) => a + b,
        0,
      );

      // Due to rounding, may not be exactly 100
      expect(intensitySum).toBeGreaterThanOrEqual(99);
      expect(intensitySum).toBeLessThanOrEqual(101);
      expect(muscleGroupSum).toBeGreaterThanOrEqual(99);
      expect(muscleGroupSum).toBeLessThanOrEqual(101);
    });

    it('returns 0 percentages when grandTotal is 0', () => {
      const result = computeExerciseUsage([], 'all', DEFAULT_SORT);

      expect(result.percentages.byIntensity.HIGH).toBe(0);
      expect(result.percentages.byIntensity.MEDIUM).toBe(0);
      expect(result.percentages.byIntensity.LOW).toBe(0);
      expect(Object.keys(result.percentages.byMuscleGroup)).toHaveLength(0);
    });
  });

  describe('muscleGroupChips', () => {
    it('includes "Todos" as first chip with total count', () => {
      const result = computeExerciseUsage(sampleRows, 'all', DEFAULT_SORT);

      expect(result.muscleGroupChips[0]).toEqual({
        value: 'all',
        label: 'Todos',
        count: 815,
      });
    });

    it('orders remaining chips by count descending', () => {
      const result = computeExerciseUsage(sampleRows, 'all', DEFAULT_SORT);

      const chips = result.muscleGroupChips.slice(1); // skip "Todos"
      const chip0 = chips[0] as { label: string };
      const chip1 = chips[1] as { label: string };
      const chip2 = chips[2] as { label: string };
      const chip3 = chips[3] as { label: string };
      const chip4 = chips[4] as { label: string };
      const chip5 = chips[5] as { label: string };
      expect(chip0.label).toBe('Piernas'); // 263
      expect(chip1.label).toBe('Pecho'); // 222
      expect(chip2.label).toBe('Espalda'); // 185
      expect(chip3.label).toBe('Brazos'); // 60
      expect(chip4.label).toBe('Hombros'); // 55
      expect(chip5.label).toBe('Core'); // 30
    });

    it('chip counts reflect full dataset (not filtered by selectedMuscleGroup)', () => {
      // Even when filtering by Pecho, chips should show all groups with full counts
      const result = computeExerciseUsage(sampleRows, '1', DEFAULT_SORT);

      const pechoChip = result.muscleGroupChips.find((c) => c.value === '1');
      expect(pechoChip?.count).toBe(222);

      const piernasChip = result.muscleGroupChips.find((c) => c.value === '2');
      expect(piernasChip?.count).toBe(263);
    });
  });

  describe('pdfRows', () => {
    it('matches rankedRows order and includes rank', () => {
      const result = computeExerciseUsage(sampleRows, 'all', DEFAULT_SORT);

      expect(result.pdfRows).toHaveLength(sampleRows.length);
      result.pdfRows.forEach((row, i) => {
        const rankedRow = result.rankedRows[i] as RankedExerciseUsageRow;
        expect(row.rank).toBe(rankedRow.rank);
        expect(row.exerciseName).toBe(rankedRow.exerciseName);
        expect(row.usageCount).toBe(rankedRow.usageCount);
      });
    });

    it('reflects muscle group filter', () => {
      const result = computeExerciseUsage(sampleRows, '1', DEFAULT_SORT);

      expect(result.pdfRows).toHaveLength(2);
      expect(result.pdfRows.every((r) => r.muscleGroupName === 'Pecho')).toBe(true);
    });

    it('reflects current sort order', () => {
      const sort: ExerciseUsageSort = { accessor: 'exerciseName', direction: 'asc' };
      const result = computeExerciseUsage(sampleRows, 'all', sort);

      expect((result.pdfRows[0] as PdfExportRow).exerciseName).toBe(
        'Curl de bíceps con mancuernas',
      );
    });
  });

  describe('getMuscleGroupDistribution', () => {
    it('returns all groups when <= MAX_MUSCLE_GROUPS', () => {
      const result = computeExerciseUsage(sampleRows, 'all', DEFAULT_SORT);
      const distribution = getMuscleGroupDistribution(result);

      expect(distribution).toHaveLength(6); // 6 unique muscle groups in sample
      expect(distribution.every((g) => !g.isOthers)).toBe(true);
      // Sorted by count descending
      expect((distribution[0] as { name: string }).name).toBe('Piernas');
      expect((distribution[1] as { name: string }).name).toBe('Pecho');
    });

    it('groups excess into "Otros" when > MAX_MUSCLE_GROUPS', () => {
      // Create rows with 8 muscle groups
      const manyGroupsRows: Rep02Result[] = [
        makeRow({ idMuscleGroup: 1, muscleGroupName: 'G1', usageCount: 100 }),
        makeRow({ idMuscleGroup: 2, muscleGroupName: 'G2', usageCount: 90 }),
        makeRow({ idMuscleGroup: 3, muscleGroupName: 'G3', usageCount: 80 }),
        makeRow({ idMuscleGroup: 4, muscleGroupName: 'G4', usageCount: 70 }),
        makeRow({ idMuscleGroup: 5, muscleGroupName: 'G5', usageCount: 60 }),
        makeRow({ idMuscleGroup: 6, muscleGroupName: 'G6', usageCount: 50 }),
        makeRow({ idMuscleGroup: 7, muscleGroupName: 'G7', usageCount: 40 }),
        makeRow({ idMuscleGroup: 8, muscleGroupName: 'G8', usageCount: 30 }),
      ];
      const result = computeExerciseUsage(manyGroupsRows, 'all', DEFAULT_SORT);
      const distribution = getMuscleGroupDistribution(result);

      expect(distribution).toHaveLength(7); // 6 top + 1 "Otros"
      const otros = distribution[6] as { isOthers: boolean; name: string; count: number };
      expect(otros.isOthers).toBe(true);
      expect(otros.name).toBe('Otros');
      expect(otros.count).toBe(70); // 40 + 30
    });

    it('preserves percentage sum in "Otros"', () => {
      const manyGroupsRows: Rep02Result[] = [
        makeRow({ idMuscleGroup: 1, muscleGroupName: 'G1', usageCount: 100 }),
        makeRow({ idMuscleGroup: 2, muscleGroupName: 'G2', usageCount: 90 }),
        makeRow({ idMuscleGroup: 3, muscleGroupName: 'G3', usageCount: 80 }),
        makeRow({ idMuscleGroup: 4, muscleGroupName: 'G4', usageCount: 70 }),
        makeRow({ idMuscleGroup: 5, muscleGroupName: 'G5', usageCount: 60 }),
        makeRow({ idMuscleGroup: 6, muscleGroupName: 'G6', usageCount: 50 }),
        makeRow({ idMuscleGroup: 7, muscleGroupName: 'G7', usageCount: 40 }),
        makeRow({ idMuscleGroup: 8, muscleGroupName: 'G8', usageCount: 30 }),
      ];
      const result = computeExerciseUsage(manyGroupsRows, 'all', DEFAULT_SORT);
      const distribution = getMuscleGroupDistribution(result);

      const totalPct = distribution.reduce((sum, g) => sum + g.percentage, 0);
      expect(totalPct).toBeGreaterThanOrEqual(99);
      expect(totalPct).toBeLessThanOrEqual(101);
    });
  });

  describe('getIntensityDistribution', () => {
    it('returns intensity segments in order: Alta, Media, Baja', () => {
      const result = computeExerciseUsage(sampleRows, 'all', DEFAULT_SORT);
      const distribution = getIntensityDistribution(result);

      expect(distribution).toHaveLength(3);
      expect((distribution[0] as { label: string }).label).toBe('Alta');
      expect((distribution[1] as { label: string }).label).toBe('Media');
      expect((distribution[2] as { label: string }).label).toBe('Baja');
    });

    it('includes correct percentages and colors', () => {
      const result = computeExerciseUsage(sampleRows, 'all', DEFAULT_SORT);
      const distribution = getIntensityDistribution(result);

      const seg0 = distribution[0] as { value: number; color: string };
      const seg1 = distribution[1] as { value: number; color: string };
      const seg2 = distribution[2] as { value: number; color: string };
      expect(seg0.value).toBe(72); // HIGH
      expect(seg0.color).toBe('var(--color-intensity-high)');
      expect(seg1.value).toBe(18); // MEDIUM
      expect(seg1.color).toBe('var(--color-intensity-medium)');
      expect(seg2.value).toBe(9); // LOW
      expect(seg2.color).toBe('var(--color-intensity-low)');
    });

    it('value is the percentage (for SegmentedBar)', () => {
      const result = computeExerciseUsage(sampleRows, 'all', DEFAULT_SORT);
      const distribution = getIntensityDistribution(result);

      // SegmentedBar uses value for width proportion
      // The percentages are the values
      expect((distribution[0] as { value: number }).value).toBe(
        result.percentages.byIntensity.HIGH,
      );
    });
  });
});
