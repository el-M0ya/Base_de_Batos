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
    expect(parsePreferences('{"textSize":"large","language":"en"}')).toEqual({
      textSize: 'large',
      language: 'en',
    });
  });

  it('uses the defaults for damaged or unexpected data', () => {
    expect(parsePreferences('{not json')).toEqual(DEFAULT_PREFERENCES);
    expect(parsePreferences('null')).toEqual(DEFAULT_PREFERENCES);
    expect(parsePreferences('"large"')).toEqual(DEFAULT_PREFERENCES);
    expect(parsePreferences('{"textSize":"huge","language":"fr"}')).toEqual(DEFAULT_PREFERENCES);
  });

  it('keeps the default language for preferences stored before it existed', () => {
    expect(parsePreferences('{"textSize":"large"}')).toEqual({ textSize: 'large', language: 'es' });
  });
});

describe('readPreferences and writePreferences', () => {
  it('remember the preferences in localStorage', () => {
    writePreferences({ textSize: 'large', language: 'en' });

    expect(readPreferences()).toEqual({ textSize: 'large', language: 'en' });
  });

  it('fall back to the defaults when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });

    expect(() => writePreferences({ textSize: 'large', language: 'es' })).not.toThrow();
    expect(readPreferences()).toEqual(DEFAULT_PREFERENCES);
  });
});

describe('applyPreferences', () => {
  it('marks the large text size and removes it again', () => {
    const root = document.createElement('html');

    applyPreferences({ textSize: 'large', language: 'es' }, root);
    expect(root).toHaveAttribute('data-text-size', 'large');

    applyPreferences({ textSize: 'normal', language: 'es' }, root);
    expect(root).not.toHaveAttribute('data-text-size');
  });

  it('sets the page language', () => {
    const root = document.createElement('html');

    applyPreferences({ textSize: 'normal', language: 'en' }, root);

    expect(root).toHaveAttribute('lang', 'en');
  });
});
