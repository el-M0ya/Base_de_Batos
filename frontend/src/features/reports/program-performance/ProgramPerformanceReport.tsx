import { useSearchParams } from 'react-router-dom';
import type { ReportDefinition } from '../components/reportsRegistry';
import { AbandonmentSection } from './AbandonmentSection';
import { AdjustmentSection } from './AdjustmentSection';
import { CorrelationSection } from './CorrelationSection';
import { SectionTabs } from './SectionTabs';
import { parseSection, type PerformanceSection } from './sections';

/**
 * REP-06 "Análisis de rendimiento y abandono" (#292): three tabs, one per query.
 *
 * @remarks
 * This component only switches tabs. The active one is kept in
 * `?section=correlation|abandonment|adjustments` so a section can be linked,
 * and only that section renders (and loads its data). Each section draws the
 * whole report page with the tabs in its filter bar, so the PDF button in the
 * header exports the section on screen.
 */
export function ProgramPerformanceReport({ report }: { report: ReportDefinition }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const active = parseSection(searchParams.get('section'));

  const tabs = (
    <SectionTabs
      active={active}
      onChange={(section: PerformanceSection) =>
        setSearchParams(
          (current) => {
            const next = new URLSearchParams(current);
            next.set('section', section);
            return next;
          },
          { replace: true },
        )
      }
    />
  );

  switch (active) {
    case 'abandonment':
      return <AbandonmentSection report={report} tabs={tabs} />;
    case 'adjustments':
      return <AdjustmentSection report={report} tabs={tabs} />;
    default:
      return <CorrelationSection report={report} tabs={tabs} />;
  }
}
