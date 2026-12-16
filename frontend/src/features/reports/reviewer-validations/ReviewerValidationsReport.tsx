import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { Alert } from '../../../shared/components/feedback/Alert';
import { buildPdfTable } from '../../../shared/export/buildPdfTable';
import { captureChartAsPng } from '../../../shared/export/captureChart';
import type { PdfExportOptions } from '../../../shared/export/exportToPdf';
import type { ColumnDef } from '../../../shared/components/DataTable/columns';
import { messages } from '../../../shared/i18n/messages';
import type { UserRole } from '../../../shared/types/roles';
import { useAuth } from '../../../shared/auth/useAuth';
import { findReport, type ReportDefinition } from '../components/reportsRegistry';
import { ReviewerReportFilters } from '../components/ReportFilters';
import { ReportView, type ReportViewState, type ReportViewProps } from '../components/ReportView';
import { useRep03 } from '../api/useReports';
import { useAdminReportOptions } from '../api/useReportOptions';
import type { Rep03Result } from '../api/types';
import {
  sortReviewerValidations,
  DEFAULT_SORT,
  buildFilterSummary,
  translateRep03Decision,
  formatValidationDate,
  getRoutineName,
} from './reviewerValidationsData';
import { ReviewerValidationsResults } from './ReviewerValidationsResults';
import { ValidationCard } from './ValidationCard';
import styles from './ReviewerValidationsReport.module.css';

const t = messages.reports.rep03;

/** Filter payload for REP-03. */
interface Rep03Filters {
  reviewerId: string | null;
  startDate: string | undefined;
  endDate: string | undefined;
}

/**
 * Container component for REP-03 "Rutinas validadas por revisor".
 *
 * @remarks
 * Handles:
 * - Admin: reviewer select (first reviewer preselected), dates, query, sort, PDF export.
 * - Trainer with can_validate: own validations only, no reviewer input.
 * - Trainer without can_validate: explanatory empty state, no query sent.
 * - Sort control (Fecha, Rutina, Decisión) with asc/desc toggle.
 * - PDF export with table and chart image.
 */
export function ReviewerValidationsReport() {
  const { user } = useAuth();
  const report = findReport('rep-03');
  const [applied, setApplied] = useState<Rep03Filters | null>(null);
  // Use string for sortBy to avoid useState setter type issues with SelectField
  const [sortBy, setSortBy] = useState<string>(DEFAULT_SORT.accessor);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>(DEFAULT_SORT.direction);
  const chartRef = useRef<HTMLDivElement>(null);
  const [hasAutoApplied, setHasAutoApplied] = useState(false);

  // Query for the report data
  const query = useRep03({
    reviewerId: applied?.reviewerId ?? '',
    startDate: applied?.startDate,
    endDate: applied?.endDate,
  });

  // Admin options for auto-apply
  const adminOptions = useAdminReportOptions();

  // Sort handlers - SelectField passes string value
  const handleSortChange = useCallback((value: string) => {
    setSortBy(value);
  }, []);

  const handleDirectionChange = useCallback(() => {
    setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
  }, []);

  // Auto-apply logic
  useEffect(() => {
    if (hasAutoApplied) return;
    if (!user) return;
    if (adminOptions.isLoading || adminOptions.isError) return;

    const filters = getAutoApplyFilters(user, adminOptions.data);
    if (filters !== null) {
      setTimeout(() => {
        setApplied(filters);
        setHasAutoApplied(true);
      }, 0);
    }
  }, [user, adminOptions.data, adminOptions.isLoading, adminOptions.isError, hasAutoApplied]);

  // Sort visible rows by active sort; same sorted array is used for cards and PDF.
  // Hooks must run in the same order every render, so these are placed before any early return.
  const rows = useMemo(() => query.data ?? [], [query.data]);
  const sortedRows = useMemo(
    () => sortReviewerValidations(rows, sortBy as keyof Rep03Result, sortDirection),
    [rows, sortBy, sortDirection],
  );

  if (report === undefined) {
    return <Alert>{messages.reports.detail.notFoundTitle}</Alert>;
  }

  if (user === null || !report.roles.includes(user.role)) {
    return <Alert>{messages.auth.notAuthorized}</Alert>;
  }

  // Check if trainer has can_validate capability
  const isTrainer = user.role === 'trainer';
  const hasValidateCapability = user.capabilities.can_validate === true;

  // Handle trainer without can_validate: show explanatory state, don't run query
  if (isTrainer && !hasValidateCapability) {
    return (
      <ReportView
        report={report}
        state="ready"
        filters={null}
      >
        <div className={styles.noPermission}>
          <p>{t.trainerNoValidatePermissionTitle}</p>
          <p>{t.trainerNoValidatePermissionDescription}</p>
        </div>
      </ReportView>
    );
  }

  // Determine state
  let state: ReportViewState;
  if (query.isLoading) state = 'loading';
  else if (query.isError) state = 'error';
  else if (applied === null) state = 'idle';
  else if (query.data === undefined || query.data.length === 0) state = 'empty';
  else state = 'ready';

  // Build reviewer name for header (admin: selected reviewer, trainer: own name)
  let reviewerName = '';
  if (isTrainer) {
    // For trainer with can_validate, find their name from admin options
    const trainer = adminOptions.data?.trainers?.find((t) => String(t.id) === String(user.id));
    reviewerName = trainer?.name ?? user.email;
  } else if (applied?.reviewerId && adminOptions.data?.trainers) {
    const trainer = adminOptions.data.trainers.find((t) => String(t.id) === String(applied.reviewerId));
    reviewerName = trainer?.name ?? String(applied.reviewerId);
  }

  // PDF column definitions - format functions accept the union type T[keyof T]
  type RowValue = Rep03Result[keyof Rep03Result];
  const pdfColumns: ColumnDef<Rep03Result>[] = [
    {
      accessor: 'idRoutine',
      header: t.columns.idRoutine,
      format: (value: RowValue) => getRoutineName({ idRoutine: value as number } as Rep03Result),
    },
    {
      accessor: 'validationDate',
      header: t.columns.validationDate,
      format: (value: RowValue) => formatValidationDate(value as string),
    },
    {
      accessor: 'decision',
      header: t.columns.decision,
      format: (value: RowValue) => translateRep03Decision(value as string),
    },
    {
      accessor: 'observations',
      header: t.columns.observations,
      format: (value: RowValue) => (value as string | null) ?? t.noObservations,
    },
  ];

  // PDF export - report is guaranteed to be defined here (checked above)
  const reportDef: ReportDefinition = report as ReportDefinition;
  async function buildExportOptions(withChart: boolean): Promise<PdfExportOptions> {
    const subtitleParts = buildFilterSummary(reviewerName, applied?.startDate, applied?.endDate);
    // Cast sortBy to keyof Rep03Result for sorting (validated by SelectField options)
    const sortedRows = sortReviewerValidations(rows, sortBy as keyof Rep03Result, sortDirection);

    const options: PdfExportOptions = {
      title: reportDef.title,
      fileName: t.pdfFileName,
      subtitle: subtitleParts,
      table: buildPdfTable(pdfColumns, sortedRows),
    };
    if (withChart && chartRef.current !== null) {
      options.chartImage = await captureChartAsPng(chartRef.current);
    }
    return options;
  }

  const getExport = async (): Promise<PdfExportOptions> => buildExportOptions(true);
  const getExportWithoutChart = async (): Promise<PdfExportOptions> => buildExportOptions(false);

  // Render card function
  const renderCard = (row: Rep03Result) => (
    <ValidationCard key={row.idValidation} row={row} />
  );

  const reportViewProps: ReportViewProps = {
    report: reportDef,
    state,
    filters: <ReviewerReportFilters onApply={setApplied} />,
    getExport,
    getExportWithoutChart,
    onRetry: () => void query.refetch(),
  };

  return (
    <ReportView {...reportViewProps}>
      {state === 'ready' && (
        <div className={styles.results} ref={chartRef}>
          <ReviewerValidationsResults
            rows={sortedRows}
            reviewerName={reviewerName}
            startDate={applied?.startDate}
            endDate={applied?.endDate}
            sortBy={sortBy as keyof Rep03Result}
            sortDirection={sortDirection}
            onSortChange={handleSortChange}
            onDirectionChange={handleDirectionChange}
            renderCard={renderCard}
          />
        </div>
      )}
    </ReportView>
  );
}

/**
 * Determines the auto-apply filters based on user role.
 * Returns null if no auto-apply should happen.
 */
function getAutoApplyFilters(
  user: { role: UserRole; id: string; capabilities: { can_validate: boolean } },
  adminData: { trainers?: { id: string; name: string }[] } | undefined,
): Rep03Filters | null {
  // Admin: select first trainer (sorted by name)
  if (user.role === 'administrator' && adminData?.trainers) {
    const trainers = [...adminData.trainers].sort((a, b) =>
      a.name.localeCompare(b.name, 'es', { sensitivity: 'base' }),
    );
    if (trainers.length === 0) return null;

    // trainers array is non-empty here, so first element exists
    const firstTrainer = trainers[0];
    if (!firstTrainer) return null;
    return {
      reviewerId: firstTrainer.id,
      startDate: undefined,
      endDate: undefined,
    };
  }

  // Trainer with can_validate: use their own id
  if (user.role === 'trainer' && user.capabilities.can_validate) {
    return {
      reviewerId: user.id,
      startDate: undefined,
      endDate: undefined,
    };
  }

  // Trainer without can_validate: no auto-apply (will show explanatory state)
  return null;
}