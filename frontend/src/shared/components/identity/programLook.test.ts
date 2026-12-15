import { Dumbbell, HeartPulse } from 'lucide-react';
import { describe, expect, it } from 'vitest';
import { programLook } from './programLook';

describe('programLook', () => {
  it('gives the same program the same look every time', () => {
    expect(programLook(1)).toEqual({ icon: Dumbbell, color: 'var(--color-primary-hover)' });
    expect(programLook(2)).toEqual({ icon: HeartPulse, color: 'var(--color-link)' });
    expect(programLook(2)).toEqual(programLook(2));
  });

  it('keeps the first 24 programs apart', () => {
    const looks = Array.from({ length: 24 }, (_, index) => programLook(index + 1));
    const keys = new Set(looks.map((look) => `${look.icon.displayName}-${look.color}`));

    expect(keys.size).toBe(24);
  });

  it('falls back to the first look for ids that are not positive', () => {
    expect(programLook(0)).toEqual(programLook(1));
  });
});
