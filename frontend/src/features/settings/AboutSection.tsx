import { Badge } from '../../shared/components/badges/Badge';
import { messages } from '../../shared/i18n/messages';
import { SettingsCard } from './SettingsCard';
import { SettingsRow } from './SettingsRow';
import styles from './AboutSection.module.css';

const t = messages.settings.about;

/** Props of the "Acerca de" card. */
export interface AboutSectionProps {
  /** App version (from `package.json`). */
  version: string;
  /** Whether the app runs on the in-browser demo data instead of the server. */
  isDemo: boolean;
}

/**
 * "Acerca de": the app version and whether it uses demo data or the server.
 *
 * @param props - Card properties.
 */
export function AboutSection({ version, isDemo }: AboutSectionProps) {
  return (
    <SettingsCard title={t.title}>
      <SettingsRow label={t.version}>
        <span className={styles.value}>{version}</span>
      </SettingsRow>
      <SettingsRow label={t.mode}>
        {isDemo ? (
          <Badge tone="info">{t.demoMode}</Badge>
        ) : (
          <Badge tone="success">{t.realMode}</Badge>
        )}
      </SettingsRow>
    </SettingsCard>
  );
}
