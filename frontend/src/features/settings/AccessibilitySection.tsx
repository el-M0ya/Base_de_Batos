import { useId } from 'react';
import { messages } from '../../shared/i18n/messages';
import type { TextSize } from '../../shared/preferences/preferences';
import { SettingsCard } from './SettingsCard';
import { SettingsRow } from './SettingsRow';
import { TextSizeControl } from './TextSizeControl';

const t = messages.settings.accessibility;

/** Props of the "Accesibilidad" card. */
export interface AccessibilitySectionProps {
  /** Text size saved in this browser. */
  textSize: TextSize;
  /** Called with the new text size. */
  onTextSizeChange: (textSize: TextSize) => void;
  /** Phone layout: the control goes under its label, full width. */
  isPhone: boolean;
}

/**
 * "Accesibilidad": the text size of the whole app, saved in this browser.
 *
 * @remarks
 * There is no "reduce motion" switch: the system setting already turns the
 * app's few animations off (see docs/frontend/settings.md).
 *
 * @param props - Card properties.
 */
export function AccessibilitySection({
  textSize,
  onTextSizeChange,
  isPhone,
}: AccessibilitySectionProps) {
  const labelId = useId();
  return (
    <SettingsCard title={t.title}>
      <SettingsRow label={t.textSize} labelId={labelId} stacked={isPhone}>
        <TextSizeControl
          value={textSize}
          onChange={onTextSizeChange}
          labelledBy={labelId}
          fullWidth={isPhone}
        />
      </SettingsRow>
    </SettingsCard>
  );
}
