import { describe, expect, it } from 'vitest';
import { selectGenerationPrograms } from './useRoutineGeneration';

describe('selectGenerationPrograms', () => {
  it('drops validate-only programs when the backend reports the flag', () => {
    expect(
      selectGenerationPrograms([
        { id: 1, name: 'Fuerza', canGenerate: true },
        { id: 2, name: 'Movilidad', canGenerate: false },
      ]),
    ).toEqual({ programs: [{ id: 1, name: 'Fuerza', canGenerate: true }], verified: true });
  });

  it('keeps every program, unverified, when the backend does not report the flag', () => {
    const programs = [
      { id: 1, name: 'Fuerza' },
      { id: 2, name: 'Movilidad' },
    ];

    expect(selectGenerationPrograms(programs)).toEqual({ programs, verified: false });
  });

  it('treats an empty list as verified', () => {
    expect(selectGenerationPrograms([])).toEqual({ programs: [], verified: true });
  });
});
