import { useId } from 'react';
import { messages } from '../../shared/i18n/messages';
import type { Language } from '../../shared/preferences/preferences';
import { SegmentedControl, type SegmentedOption } from './SegmentedControl';
import { SettingsCard } from './SettingsCard';
import { SettingsRow } from './SettingsRow';

const t = messages.settings.language;

/** Each language named in itself, so it can be found whatever the current language. */
const LANGUAGE_OPTIONS: readonly SegmentedOption<Language>[] = [
  { value: 'es', label: t.options.es, lang: 'es' },
  { value: 'en', label: t.options.en, lang: 'en' },
];

/** Props of the "Idioma" card. */
export interface LanguageSectionProps {
  /** Language saved in this browser. */
  language: Language;
  /** Called with the new language. */
  onLanguageChange: (language: Language) => void;
  /** Phone layout: the control goes under its label, full width. */
  isPhone: boolean;
}

/**
 * "Idioma": the language of the whole interface, saved in this browser.
 *
 * @param props - Card properties.
 */
export function LanguageSection({ language, onLanguageChange, isPhone }: LanguageSectionProps) {
  const labelId = useId();
  return (
    <SettingsCard title={t.title}>
      <SettingsRow label={t.label} labelId={labelId} description={t.description} stacked={isPhone}>
        <SegmentedControl
          options={LANGUAGE_OPTIONS}
          value={language}
          onChange={onLanguageChange}
          labelledBy={labelId}
          fullWidth={isPhone}
        />
      </SettingsRow>
    </SettingsCard>
  );
}
