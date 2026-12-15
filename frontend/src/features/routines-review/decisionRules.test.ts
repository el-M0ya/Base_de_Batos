import { describe, expect, it } from 'vitest';
import { canSubmitDecision, isRejectionDecision } from './decisionRules';

describe('decisionRules', () => {
  describe('isRejectionDecision', () => {
    it('returns true for REJECTED decision', () => {
      expect(isRejectionDecision('REJECTED')).toBe(true);
    });

    it('returns false for APPROVED decision', () => {
      expect(isRejectionDecision('APPROVED')).toBe(false);
    });
  });

  describe('canSubmitDecision', () => {
    it('returns true for approval (no observations required)', () => {
      expect(canSubmitDecision(false, false)).toBe(true);
      expect(canSubmitDecision(false, true)).toBe(true);
    });

    it('returns false for rejection without observations', () => {
      expect(canSubmitDecision(true, false)).toBe(false);
    });

    it('returns true for rejection with observations', () => {
      expect(canSubmitDecision(true, true)).toBe(true);
    });
  });
});
