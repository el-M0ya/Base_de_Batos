import { describe, expect, it } from 'vitest';
import { sortAlphabetically } from './sortAlphabetically';

/** Sorts plain names and returns them. */
function sortNames(names: string[]): string[] {
  return sortAlphabetically(names, (name) => name);
}

describe('sortAlphabetically', () => {
  it('ignores case and accents', () => {
    expect(sortNames(['beta', 'Álvaro', 'alberto', 'Carla'])).toEqual([
      'alberto',
      'Álvaro',
      'beta',
      'Carla',
    ]);
  });

  it('reads digits as numbers', () => {
    expect(sortNames(['Sede 10', 'Sede 2', 'Sede 1'])).toEqual(['Sede 1', 'Sede 2', 'Sede 10']);
  });

  it('keeps the original order of equal texts and does not change the input', () => {
    const items = [
      { id: 1, name: 'Pecho' },
      { id: 2, name: 'Espalda' },
      { id: 3, name: 'pecho' },
    ];

    const sorted = sortAlphabetically(items, (item) => item.name);

    expect(sorted.map((item) => item.id)).toEqual([2, 1, 3]);
    expect(items.map((item) => item.id)).toEqual([1, 2, 3]);
  });
});
