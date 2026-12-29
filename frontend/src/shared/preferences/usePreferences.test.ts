import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { resetPreferencesStore } from './preferencesStore';
import { usePreferences } from './usePreferences';

afterEach(() => {
  localStorage.clear();
  resetPreferencesStore();
  document.documentElement.removeAttribute('data-text-size');
});

describe('usePreferences', () => {
  it('starts from the stored preferences', () => {
    localStorage.setItem('forjafit:preferences', '{"textSize":"large"}');

    const { result } = renderHook(() => usePreferences());

    expect(result.current.preferences).toEqual({ textSize: 'large', language: 'es' });
  });

  it('re-renders every user of the hook after a change', () => {
    const first = renderHook(() => usePreferences());
    const second = renderHook(() => usePreferences());

    act(() => first.result.current.updatePreferences({ textSize: 'large' }));

    expect(second.result.current.preferences.textSize).toBe('large');
    expect(document.documentElement).toHaveAttribute('data-text-size', 'large');
  });
});
