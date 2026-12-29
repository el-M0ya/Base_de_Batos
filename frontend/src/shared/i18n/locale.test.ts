import { afterEach, describe, expect, it, vi } from 'vitest';

/** Loads the i18n modules again, as a page reload would. */
async function loadFresh() {
  vi.resetModules();
  const { language, intlLocale } = await import('./locale');
  const { messages } = await import('./messages');
  const { formatDate } = await import('./formatDate');
  return { language, intlLocale, messages, formatDate };
}

afterEach(() => {
  localStorage.clear();
  vi.resetModules();
});

describe('locale', () => {
  it('uses Spanish when nothing was chosen', async () => {
    const { language, intlLocale, messages } = await loadFresh();

    expect(language).toBe('es');
    expect(intlLocale).toBe('es');
    expect(messages.nav.settings).toBe('Configuración');
  });

  it('uses English texts and formats after English was chosen', async () => {
    localStorage.setItem('forjafit:preferences', '{"textSize":"normal","language":"en"}');

    const { language, messages, formatDate } = await loadFresh();

    expect(language).toBe('en');
    expect(messages.nav.settings).toBe('Settings');
    expect(messages.reports.detail.resultsCount(1)).toBe('1 result');
    expect(formatDate('2026-11-28')).toBe('Nov 28, 2026');
  });
});
