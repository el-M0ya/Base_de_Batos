import { describe, expect, it } from 'vitest';
import { messages } from '../../../shared/i18n/messages';
import type { Rep03Result } from '../api/types';
import {
  translateRep03Decision,
  reviewerValidationsChartData,
  buildDecisionSegments,
  getSummaryCounts,
  getRoutineName,
  formatValidationDate,
  getDecisionTone,
  getDecisionIcon,
  sortReviewerValidations,
  resultsCount,
  REVIEWER_VALIDATIONS_SORT_OPTIONS,
  SORT_LABELS,
} from './reviewerValidationsData';

const t = messages.reports.rep03;

const sampleRows: Rep03Result[] = [
  {
    idValidation: 501,
    idRoutine: 1001,
    routineName: 'Fuerza tren superior',
    idReviewer: 'user-chief@forjafit.demo',
    reviewerName: 'Ana Lorente',
    validationDate: '2026-12-01',
    decision: 'APPROVED',
    observations: 'Buena progresión',
  },
  {
    idValidation: 502,
    idRoutine: 1007,
    routineName: 'Resistencia y cardio',
    idReviewer: 'user-chief@forjafit.demo',
    reviewerName: 'Ana Lorente',
    validationDate: '2026-12-05',
    decision: 'REJECTED',
    observations: 'Revisar la intensidad',
  },
  {
    idValidation: 503,
    idRoutine: 1004,
    routineName: 'Movilidad y control articular',
    idReviewer: 'user-trainer@forjafit.demo',
    reviewerName: 'Ana Lorente',
    validationDate: '2026-12-08',
    decision: 'APPROVED',
    observations: null,
  },
];

describe('reviewerValidationsData', () => {
  describe('translateRep03Decision', () => {
    it('translates APPROVED', () => {
      expect(translateRep03Decision('APPROVED')).toBe(t.decisions.approved);
    });
    it('translates REJECTED', () => {
      expect(translateRep03Decision('REJECTED')).toBe(t.decisions.rejected);
    });
    it('handles unknown decision', () => {
      expect(translateRep03Decision('UNKNOWN')).toBe(t.decisions.unknown('UNKNOWN'));
    });
  });

  describe('reviewerValidationsChartData', () => {
    it('groups by decision', () => {
      const data = reviewerValidationsChartData(sampleRows);
      expect(data).toHaveLength(2);
      const approved = data.find((d) => d.label === t.decisions.approved);
      const rejected = data.find((d) => d.label === t.decisions.rejected);
      expect(approved?.value).toBe(2);
      expect(rejected?.value).toBe(1);
    });
  });

  describe('buildDecisionSegments', () => {
    it('returns segments with correct colors', () => {
      const segments = buildDecisionSegments(sampleRows);
      expect(segments).toHaveLength(2);
      expect(segments[0]).toEqual({
        key: 'approved',
        label: t.decisions.approved,
        value: 2,
        color: 'var(--color-success)',
      });
      expect(segments[1]).toEqual({
        key: 'rejected',
        label: t.decisions.rejected,
        value: 1,
        color: 'var(--color-error)',
      });
    });
  });

  describe('getSummaryCounts', () => {
    it('returns correct counts', () => {
      const summary = getSummaryCounts(sampleRows);
      expect(summary).toEqual({
        total: 3,
        approved: 2,
        rejected: 1,
        approvalRate: 67, // 2/3 * 100 = 66.66 -> 67
      });
    });

    it('handles empty array', () => {
      const summary = getSummaryCounts([]);
      expect(summary).toEqual({
        total: 0,
        approved: 0,
        rejected: 0,
        approvalRate: 0,
      });
    });
  });

  describe('getRoutineName', () => {
    it('returns routine name from row', () => {
      const row = sampleRows[0];
      if (!row) throw new Error('Test setup error: sampleRows[0] is undefined');
      expect(getRoutineName(row)).toBe('Fuerza tren superior');
    });

    it('returns empty string when no routine name', () => {
      const row: Rep03Result = {
        idValidation: 999,
        idRoutine: 1,
        idReviewer: 'user-x@forjafit.demo',
        reviewerName: 'Test',
        validationDate: '2026-12-01',
        decision: 'APPROVED',
        observations: null,
        routineName: undefined,
      };
      expect(getRoutineName(row)).toBe('');
    });
  });

  describe('formatValidationDate', () => {
    it('formats ISO date', () => {
      const formatted = formatValidationDate('2026-12-01');
      expect(formatted).toContain(t.datePrefix);
      expect(formatted).toContain('dic');
    });
  });

  describe('getDecisionTone', () => {
    it('returns success for APPROVED', () => {
      expect(getDecisionTone('APPROVED')).toBe('success');
    });
    it('returns error for REJECTED', () => {
      expect(getDecisionTone('REJECTED')).toBe('error');
    });
    it('returns neutral for unknown', () => {
      expect(getDecisionTone('UNKNOWN')).toBe('neutral');
    });
  });

  describe('getDecisionIcon', () => {
    it('returns check for APPROVED', () => {
      expect(getDecisionIcon('APPROVED')).toBe('check');
    });
    it('returns x for REJECTED', () => {
      expect(getDecisionIcon('REJECTED')).toBe('x');
    });
  });

  describe('sortReviewerValidations', () => {
    it('sorts by validationDate desc by default', () => {
      const rows = sortReviewerValidations(sampleRows, 'validationDate', 'desc');
      const firstRow = rows[0];
      const secondRow = rows[1];
      const thirdRow = rows[2];
      if (firstRow && secondRow && thirdRow) {
        expect(getRoutineName(firstRow)).toBe('Movilidad y control articular'); // newest first (2026-12-08)
        expect(getRoutineName(secondRow)).toBe('Resistencia y cardio'); // 2026-12-05
        expect(getRoutineName(thirdRow)).toBe('Fuerza tren superior'); // 2026-12-01
      }
    });

    it('sorts by idRoutine asc', () => {
      const rows = sortReviewerValidations(sampleRows, 'idRoutine', 'asc');
      const firstRow = rows[0];
      const secondRow = rows[1];
      const thirdRow = rows[2];
      if (firstRow && secondRow && thirdRow) {
        expect(getRoutineName(firstRow)).toBe('Fuerza tren superior');
        expect(getRoutineName(secondRow)).toBe('Movilidad y control articular');
        expect(getRoutineName(thirdRow)).toBe('Resistencia y cardio');
      }
    });

    it('preserves observations in sorted rows', () => {
      const rows = sortReviewerValidations(sampleRows, 'validationDate', 'desc');
      const firstRow = rows[0];
      const secondRow = rows[1];
      const thirdRow = rows[2];
      if (firstRow && secondRow && thirdRow) {
        expect(firstRow.observations).toBeNull();
        expect(secondRow.observations).toBe('Revisar la intensidad');
        expect(thirdRow.observations).toBe('Buena progresión');
      }
    });
  });

  describe('sort options', () => {
    it('uses translated labels', () => {
      const dateOption = REVIEWER_VALIDATIONS_SORT_OPTIONS.find(
        (o) => o.value === 'validationDate',
      );
      const routineOption = REVIEWER_VALIDATIONS_SORT_OPTIONS.find((o) => o.value === 'idRoutine');
      const decisionOption = REVIEWER_VALIDATIONS_SORT_OPTIONS.find((o) => o.value === 'decision');
      expect(dateOption?.label).toBe(t.columns.validationDate);
      expect(routineOption?.label).toBe(t.columns.idRoutine);
      expect(decisionOption?.label).toBe(t.columns.decision);
    });
  });

  describe('sort labels', () => {
    it('returns translated asc/desc labels', () => {
      expect(SORT_LABELS.asc).toBe(t.sortAsc);
      expect(SORT_LABELS.desc).toBe(t.sortDesc);
    });
  });

  describe('resultsCount', () => {
    it('returns singular for 1', () => {
      expect(resultsCount(1)).toBe('1 validación');
    });
    it('returns plural for 2', () => {
      expect(resultsCount(2)).toBe('2 validaciones');
    });
    it('returns plural for 0', () => {
      expect(resultsCount(0)).toBe('0 validaciones');
    });
  });
});
