import { describe, expect, it } from 'vitest';
import {
  computeSummary,
  intensitySegments,
  rep01SortOptions,
  getRep01SortValue,
  toPdfRows,
} from './programRoutinesData';
import type { Rep01Result } from '../api/types';

const createMockRow = (overrides: Partial<Rep01Result> = {}): Rep01Result => ({
  idRoutine: 1001,
  status: 'APPROVED',
  idTrainerCreator: 2,
  trainerName: 'Marcos García',
  creationDate: '2026-11-25',
  totalExercises: 8,
  intensityLevel: 'MEDIUM',
  cardioRatio: 0.3,
  strengthRatio: 0.5,
  flexibilityRatio: 0.2,
  coveredMuscleGroupIds: [1, 2, 3],
  routineName: 'Fuerza tren superior',
  ...overrides,
});

const mockRows: Rep01Result[] = [
  createMockRow({
    idRoutine: 1001,
    status: 'APPROVED',
    idTrainerCreator: 2,
    trainerName: 'Marcos García',
    creationDate: '2026-11-25',
    totalExercises: 8,
    intensityLevel: 'MEDIUM',
    cardioRatio: 0.3,
    strengthRatio: 0.5,
    flexibilityRatio: 0.2,
    coveredMuscleGroupIds: [1, 2, 3],
    routineName: 'Fuerza tren superior',
  }),
  createMockRow({
    idRoutine: 1007,
    status: 'APPROVED',
    idTrainerCreator: 3,
    trainerName: 'Ana Lorente',
    creationDate: '2026-11-29',
    totalExercises: 10,
    intensityLevel: 'HIGH',
    cardioRatio: 0.2,
    strengthRatio: 0.65,
    flexibilityRatio: 0.15,
    coveredMuscleGroupIds: [2, 4],
    routineName: 'Acondicionamiento completo',
  }),
  createMockRow({
    idRoutine: 1010,
    status: 'PENDING_REVIEW',
    idTrainerCreator: 2,
    trainerName: 'Marcos García',
    creationDate: '2026-12-01',
    totalExercises: 6,
    intensityLevel: 'LOW',
    cardioRatio: 0.4,
    strengthRatio: 0.4,
    flexibilityRatio: 0.2,
    coveredMuscleGroupIds: [1, 5],
    routineName: null,
  }),
];

/** Returns a fixture row, failing the test clearly when it is missing. */
function fixture(row: Rep01Result | undefined): Rep01Result {
  if (row === undefined) throw new Error('Missing fixture row');
  return row;
}

describe('programRoutinesData', () => {
  describe('computeSummary', () => {
    it('calculates correct summary numbers', () => {
      const summary = computeSummary(mockRows);
      expect(summary.total).toBe(3);
      expect(summary.distinctTrainers).toBe(2);
      expect(summary.avgExercises).toBe(8);
      expect(summary.approved).toBe(2);
      expect(summary.approvedLabel).toBe('2 / 3 aprobadas');
    });

    it('handles empty array', () => {
      const summary = computeSummary([]);
      expect(summary.total).toBe(0);
      expect(summary.distinctTrainers).toBe(0);
      expect(summary.avgExercises).toBe(0);
      expect(summary.approved).toBe(0);
      expect(summary.approvedLabel).toBe('0 / 0 aprobadas');
    });

    it('rounds avg exercises to 1 decimal', () => {
      const rows: Rep01Result[] = [
        createMockRow({ idRoutine: 1, totalExercises: 7 }),
        createMockRow({ idRoutine: 2, totalExercises: 8 }),
      ];
      const summary = computeSummary(rows);
      expect(summary.avgExercises).toBe(7.5);
    });
  });

  describe('intensitySegments', () => {
    it('returns segments in HIGH, MEDIUM, LOW order', () => {
      const segments = intensitySegments(mockRows);
      expect(segments.map((s) => s.key)).toEqual(['HIGH', 'MEDIUM', 'LOW']);
    });

    it('counts correctly', () => {
      const segments = intensitySegments(mockRows);
      const high = segments.find((s) => s.key === 'HIGH');
      const medium = segments.find((s) => s.key === 'MEDIUM');
      const low = segments.find((s) => s.key === 'LOW');
      expect(high?.value).toBe(1);
      expect(medium?.value).toBe(1);
      expect(low?.value).toBe(1);
    });

    it('uses correct CSS variable colors', () => {
      const segments = intensitySegments(mockRows);
      expect(segments[0]?.color).toBe('var(--color-intensity-high)');
      expect(segments[1]?.color).toBe('var(--color-intensity-medium)');
      expect(segments[2]?.color).toBe('var(--color-intensity-low)');
    });

    it('handles empty array', () => {
      const segments = intensitySegments([]);
      expect(segments.every((s) => s.value === 0)).toBe(true);
    });
  });

  describe('rep01SortOptions', () => {
    it('has 8 options', () => {
      expect(rep01SortOptions).toHaveLength(8);
    });

    it('has correct values and labels', () => {
      expect(rep01SortOptions).toEqual([
        { value: 'creationDate', label: 'Fecha (más reciente)' },
        { value: 'trainerName', label: 'Entrenador (A–Z)' },
        { value: 'status', label: 'Estado' },
        { value: 'intensityLevel', label: 'Intensidad (Baja → Alta)' },
        { value: 'totalExercises', label: 'Nº ejercicios' },
        { value: 'strengthRatio', label: '% Fuerza' },
        { value: 'cardioRatio', label: '% Cardio' },
        { value: 'flexibilityRatio', label: '% Flexibilidad' },
      ]);
    });
  });

  describe('getRep01SortValue', () => {
    it('maps intensity LOW=1, MEDIUM=2, HIGH=3', () => {
      const lowRow = fixture(mockRows.find((r) => r.intensityLevel === 'LOW'));
      const mediumRow = fixture(mockRows.find((r) => r.intensityLevel === 'MEDIUM'));
      const highRow = fixture(mockRows.find((r) => r.intensityLevel === 'HIGH'));

      expect(getRep01SortValue(lowRow, 'intensityLevel')).toBe(1);
      expect(getRep01SortValue(mediumRow, 'intensityLevel')).toBe(2);
      expect(getRep01SortValue(highRow, 'intensityLevel')).toBe(3);
    });

    it('maps status APPROVED=0, others=1', () => {
      const approvedRow = fixture(mockRows.find((r) => r.status === 'APPROVED'));
      const pendingRow = fixture(mockRows.find((r) => r.status === 'PENDING_REVIEW'));

      expect(getRep01SortValue(approvedRow, 'status')).toBe(0);
      expect(getRep01SortValue(pendingRow, 'status')).toBe(1);
    });

    it('returns raw value for other accessors', () => {
      const row = fixture(mockRows[0]);
      expect(getRep01SortValue(row, 'trainerName')).toBe('Marcos García');
      expect(getRep01SortValue(row, 'totalExercises')).toBe(8);
      expect(getRep01SortValue(row, 'strengthRatio')).toBe(0.5);
    });
  });

  describe('toPdfRows', () => {
    it('resolves muscle group names from map', () => {
      const muscleGroupMap = new Map<string, string>([
        ['1', 'Piernas'],
        ['2', 'Pecho'],
        ['3', 'Espalda'],
        ['4', 'Hombros'],
        ['5', 'Core'],
      ]);

      const pdfRows = toPdfRows(mockRows, muscleGroupMap, 'Test Program', {});

      expect(pdfRows).toHaveLength(3);
      expect(pdfRows[0]?.muscleGroups).toBe('Piernas, Pecho, Espalda');
      expect(pdfRows[1]?.muscleGroups).toBe('Pecho, Hombros');
      expect(pdfRows[2]?.muscleGroups).toBe('Piernas, Core');
    });

    it('falls back to #id when muscle group not in map', () => {
      const muscleGroupMap = new Map<string, string>([['1', 'Piernas']]);
      const pdfRows = toPdfRows([fixture(mockRows[0])], muscleGroupMap, 'Test Program', {});
      expect(pdfRows[0]?.muscleGroups).toBe('Piernas, #2, #3');
    });

    it('shows em dash when no muscle groups', () => {
      const row = createMockRow({ coveredMuscleGroupIds: [] });
      const pdfRows = toPdfRows([row], new Map(), 'Test Program', {});
      expect(pdfRows[0]?.muscleGroups).toBe('—');
    });

    it('uses routineName fallback when null', () => {
      const row = createMockRow({ routineName: null, idRoutine: 999 });
      const pdfRows = toPdfRows([row], new Map(), 'Test Program', {});
      expect(pdfRows[0]?.routine).toBe('Rutina #999');
    });

    it('shows the status in Spanish', () => {
      const pdfRows = toPdfRows(mockRows, new Map(), 'Test Program', {});
      expect(pdfRows[0]?.status).toBe('Aprobada');
      expect(pdfRows[2]?.status).toBe('Pendiente de revisión');
    });

    it('formats percentages correctly', () => {
      const pdfRows = toPdfRows(mockRows, new Map(), 'Test Program', {});
      // formatPercent uses non-breaking space (U+00A0) for Spanish locale
      const nbsp = '\u00A0';
      expect(pdfRows[0]?.strength).toBe(`50${nbsp}%`);
      expect(pdfRows[0]?.cardio).toBe(`30${nbsp}%`);
      expect(pdfRows[0]?.flexibility).toBe(`20${nbsp}%`);
    });

    it('translates intensity via intensityName', () => {
      const pdfRows = toPdfRows(mockRows, new Map(), 'Test Program', {});
      // intensityName uses messages.intensityLevels which has 'Medio' for MEDIUM, 'Alto' for HIGH, 'Bajo' for LOW
      expect(pdfRows[0]?.intensity).toBe('Medio');
      expect(pdfRows[1]?.intensity).toBe('Alto');
      expect(pdfRows[2]?.intensity).toBe('Bajo');
    });
  });
});
