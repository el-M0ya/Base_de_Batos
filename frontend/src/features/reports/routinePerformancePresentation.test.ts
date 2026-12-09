import { describe, expect, it } from 'vitest';
import {
  getRoutineCompletionTone,
  ROUTINE_COMPLETION_SUCCESS_THRESHOLD,
} from './routinePerformancePresentation';

describe('routine performance presentation', () => {
  it('uses green only for completion rates above 80 percent', () => {
    expect(ROUTINE_COMPLETION_SUCCESS_THRESHOLD).toBe(0.8);
    expect(getRoutineCompletionTone(0.81)).toBe('success');
    expect(getRoutineCompletionTone(0.8)).toBe('info');
    expect(getRoutineCompletionTone(0.79)).toBe('info');
  });
});
