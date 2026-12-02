import { useState } from 'react';
import { DataTable } from '../../shared/components/DataTable/DataTable';
import type { SortDirection } from '../../shared/components/DataTable/columns';
import { sortRows } from '../../shared/components/DataTable/sortRows';
import { useAuth } from '../../shared/auth/useAuth';
import { Alert } from '../../shared/components/Alert';
import { ExportPdfButton } from '../../shared/components/ExportPdfButton';
import { buildPdfTable } from '../../shared/export/buildPdfTable';
import type { PdfExportOptions } from '../../shared/export/exportToPdf';
import { messages } from '../../shared/i18n/messages';
import { useRoutines } from './useRoutines';
import type { RoutineSummary } from '../../shared/types/routine';
import { routineColumns } from './routineColumns';
import styles from './RoutinesView.module.css';

const t = messages.routines;

interface RoutineSort {
  accessor: keyof RoutineSummary;
  direction: 'asc' | 'desc';
}

const INITIAL_SORT: RoutineSort = {
  accessor: routineColumns.find((c) => c.sortable !== false)?.accessor ?? 'id',
  direction: 'asc',
};

/** Coordinates the routine list: loading, sorting, PDF export. */
export function RoutinesView() {
  const { user } = useAuth();
  const routinesQuery = useRoutines();
  const [sort, setSort] = useState<RoutineSort>(INITIAL_SORT);

  const routines = routinesQuery.data ?? [];

  function handleSortChange(accessor: keyof RoutineSummary | null, direction: SortDirection) {
    if (accessor !== null) {
      setSort({ accessor, direction: direction ?? 'asc' });
    }
  }

  function getExport(): PdfExportOptions {
    const rows = sortRows(routines, sort.accessor, sort.direction);
    return {
      title: t.title,
      fileName: t.pdfFileName,
      table: buildPdfTable(routineColumns, rows),
    };
  }

  const canViewDetail = user?.role === 'trainer' || user?.role === 'administrator';

  return (
    <section className={styles.view} aria-labelledby="routines-title">
      <div className={styles.header}>
        <div>
          <h1 id="routines-title">{t.title}</h1>
          <p>{t.subtitle}</p>
        </div>
        <ExportPdfButton
          getExport={getExport}
          disabled={routinesQuery.isLoading || routines.length === 0}
        />
      </div>

      {routinesQuery.error !== null && routinesQuery.error !== undefined && (
        <Alert>{routinesQuery.error.message || t.errors.loadFailed}</Alert>
      )}

      <DataTable
        columns={routineColumns}
        data={routines}
        loading={routinesQuery.isLoading}
        onSortChange={handleSortChange}
        ariaLabel={t.tableLabel}
      />

      {!canViewDetail && routines.length > 0 && (
        <p className={styles.hint}>
          {messages.auth.notAuthorized}
        </p>
      )}
    </section>
  );
}
