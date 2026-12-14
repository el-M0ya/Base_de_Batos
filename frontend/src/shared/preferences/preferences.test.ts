import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_PREFERENCES,
  applyPreferences,
  parsePreferences,
  readPreferences,
  writePreferences,
} from './preferences';

afterEach(() => {
  localStorage.clear();
});

describe('parsePreferences', () => {
  it('uses the defaults when nothing was stored', () => {
    expect(parsePreferences(null)).toEqual(DEFAULT_PREFERENCES);
  });

  it('reads valid stored preferences', () => {
    expect(parsePreferences('{"textSize":"large"}')).toEqual({ textSize: 'large' });
  });

  it('uses the defaults for damaged or unexpected data', () => {
    expect(parsePreferences('{not json')).toEqual(DEFAULT_PREFERENCES);
    expect(parsePreferences('null')).toEqual(DEFAULT_PREFERENCES);
    expect(parsePreferences('"large"')).toEqual(DEFAULT_PREFERENCES);
    expect(parsePreferences('{"textSize":"huge"}')).toEqual(DEFAULT_PREFERENCES);
  });
});

describe('readPreferences and writePreferences', () => {
  it('remember the preferences in localStorage', () => {
    writePreferences({ textSize: 'large' });

    expect(readPreferences()).toEqual({ textSize: 'large' });
  });

  it('fall back to the defaults when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });

    expect(() => writePreferences({ textSize: 'large' })).not.toThrow();
    expect(readPreferences()).toEqual(DEFAULT_PREFERENCES);
  });
});

describe('applyPreferences', () => {
  it('marks the large text size and removes it again', () => {
    const root = document.createElement('html');

    applyPreferences({ textSize: 'large' }, root);
    expect(root).toHaveAttribute('data-text-size', 'large');

    applyPreferences({ textSize: 'normal' }, root);
    expect(root).not.toHaveAttribute('data-text-size');
  });
});
