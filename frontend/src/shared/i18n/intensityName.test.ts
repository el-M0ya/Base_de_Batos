import { describe, expect, it } from 'vitest';
import { intensityKey, intensityName } from './intensityName';

describe('intensityName', () => {
  it('names backend and catalog values and leaves unknown ones untouched', () => {
    expect(intensityName('LOW')).toBe('Bajo');
    expect(intensityName('medio')).toBe('Medio');
    expect(intensityName(' Alto ')).toBe('Alto');
    expect(intensityName('EXTREME')).toBe('EXTREME');
  });

  it('shows the empty value when there is no intensity', () => {
    expect(intensityName(null)).toBe('—');
    expect(intensityName('  ')).toBe('—');
  });

  it('maps both languages to the same canonical level', () => {
    expect(intensityKey('bajo')).toBe('LOW');
    expect(intensityKey('HIGH')).toBe('HIGH');
    expect(intensityKey('otro')).toBeUndefined();
  });
});
