import { messages } from '../../../shared/i18n/messages';
import { PERFORMANCE_SECTIONS, type PerformanceSection } from './sections';
import styles from './SectionTabs.module.css';

const t = messages.reports.programPerformance;

/** Props of the REP-06 tabs. */
export interface SectionTabsProps {
  active: PerformanceSection;
  onChange: (section: PerformanceSection) => void;
}

/**
 * Segmented control on top of REP-06: Correlación · Abandono · Ajustes.
 *
 * @remarks
 * Each section renders its own report body, so these are plain buttons with
 * `aria-pressed` instead of a tab/tabpanel pair.
 */
export function SectionTabs({ active, onChange }: SectionTabsProps) {
  return (
    <div className={styles.tabs} role="group" aria-label={t.tabsLabel}>
      {PERFORMANCE_SECTIONS.map((section) => (
        <button
          key={section}
          type="button"
          className={section === active ? `${styles.tab} ${styles.active}` : styles.tab}
          aria-pressed={section === active}
          onClick={() => onChange(section)}
        >
          {t.tabs[section]}
        </button>
      ))}
    </div>
  );
}
