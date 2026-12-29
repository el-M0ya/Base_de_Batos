import { useId } from 'react';
import { messages } from '../../shared/i18n/messages';
import type { TextSize } from '../../shared/preferences/preferences';
import { SegmentedControl, type SegmentedOption } from './SegmentedControl';
import { SettingsCard } from './SettingsCard';
import { SettingsRow } from './SettingsRow';

const t = messages.settings.accessibility;

/** Options in display order: "Normal | Grande". */
const TEXT_SIZE_OPTIONS: readonly SegmentedOption<TextSize>[] = [
  { value: 'normal', label: t.textSizes.normal },
  { value: 'large', label: t.textSizes.large },
];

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
        <SegmentedControl
          options={TEXT_SIZE_OPTIONS}
          value={textSize}
          onChange={onTextSizeChange}
          labelledBy={labelId}
          fullWidth={isPhone}
        />
      </SettingsRow>
    </SettingsCard>
  );
}
