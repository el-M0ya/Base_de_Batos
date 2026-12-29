import { describe, expect, it } from 'vitest';
import { routineName } from './routineName';

describe('routineName', () => {
  it('returns the trimmed name', () => {
    expect(routineName('  Fuerza tren superior ', 1001)).toBe('Fuerza tren superior');
  });

  it('falls back to the id when the backend sends no name', () => {
    expect(routineName(undefined, 1001)).toBe('Rutina #1001');
    expect(routineName(null, '41')).toBe('Rutina #41');
  });

  it('falls back to the id when the name is blank', () => {
    expect(routineName('   ', 7)).toBe('Rutina #7');
  });

  it("keeps the backend's adjusted suffix in the interface language", () => {
    expect(routineName('Fuerza tren superior (ajustada)', 9)).toBe(
      'Fuerza tren superior (ajustada)',
    );
  });
});
