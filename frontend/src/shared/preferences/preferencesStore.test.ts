import { afterEach, describe, expect, it, vi } from 'vitest';
import { preferencesStore, resetPreferencesStore } from './preferencesStore';

const root = document.documentElement;

afterEach(() => {
  localStorage.clear();
  resetPreferencesStore();
  root.removeAttribute('data-text-size');
});

describe('preferencesStore', () => {
  it('applies the stored preferences on start', () => {
    localStorage.setItem('forjafit:preferences', '{"textSize":"large"}');

    preferencesStore.start();

    expect(root).toHaveAttribute('data-text-size', 'large');
  });

  it('stores, applies and announces each change', () => {
    const listener = vi.fn();
    preferencesStore.subscribe(listener);

    preferencesStore.update({ textSize: 'large' });

    expect(preferencesStore.get()).toEqual({ textSize: 'large', language: 'es' });
    expect(localStorage.getItem('forjafit:preferences')).toBe(
      '{"textSize":"large","language":"es"}',
    );
    expect(root).toHaveAttribute('data-text-size', 'large');
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('keeps the same object until something changes', () => {
    const first = preferencesStore.get();

    expect(preferencesStore.get()).toBe(first);

    preferencesStore.update({ textSize: 'large' });

    expect(preferencesStore.get()).not.toBe(first);
  });

  it('stops notifying a removed listener', () => {
    const listener = vi.fn();
    const unsubscribe = preferencesStore.subscribe(listener);

    unsubscribe();
    preferencesStore.update({ textSize: 'large' });

    expect(listener).not.toHaveBeenCalled();
  });
});
