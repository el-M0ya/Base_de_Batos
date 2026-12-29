import { describe, expect, it } from 'vitest';
import { en } from './messages.en';
import { es } from './messages.es';

/** Every text path of a dictionary, e.g. `login.submit`. */
function keysOf(value: unknown, prefix = ''): string[] {
  if (typeof value !== 'object' || value === null) return [prefix];
  return Object.entries(value).flatMap(([key, child]) =>
    keysOf(child, prefix === '' ? key : `${prefix}.${key}`),
  );
}

describe('messages.en', () => {
  it('has exactly the keys of the Spanish dictionary', () => {
    expect(keysOf(en).sort()).toEqual(keysOf(es).sort());
  });

  it('writes counts with the right English plural', () => {
    const count = en.trainingPrograms.cards.muscleGroupCount;

    expect(count(0)).toBe('0 muscle groups');
    expect(count(1)).toBe('1 muscle group');
    expect(count(3)).toBe('3 muscle groups');
  });

  it('calls the trainer who validates routines Room Chief', () => {
    expect(en.roles.roomChief).toBe('Room Chief');
  });

  it('names each language in itself in both dictionaries', () => {
    expect(en.settings.language.options).toEqual(es.settings.language.options);
  });
});
