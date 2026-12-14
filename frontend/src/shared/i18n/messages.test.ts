import { describe, expect, it } from 'vitest';
import { messages } from './messages';

describe('messages', () => {
  it("writes a program's muscle-group count with the right plural", () => {
    const muscleGroupCount = messages.trainingPrograms.cards.muscleGroupCount;

    expect(muscleGroupCount(0)).toBe('0 grupos musculares');
    expect(muscleGroupCount(1)).toBe('1 grupo muscular');
    expect(muscleGroupCount(3)).toBe('3 grupos musculares');
  });
});
