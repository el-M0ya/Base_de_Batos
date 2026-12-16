import { User } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useAuth } from '../../../shared/auth/useAuth';
import { Button } from '../../../shared/components/forms/Button';
import { ErrorState } from '../../../shared/components/feedback/ErrorState';
import { LoadingState } from '../../../shared/components/feedback/LoadingState';
import { RoundIcon } from '../../../shared/components/identity/RoundIcon';
import { SelectField, type SelectOption } from '../../../shared/components/forms/SelectField';
import { TextField } from '../../../shared/components/forms/TextField';
import { messages } from '../../../shared/i18n/messages';
import { useAdminReportOptions, useTrainerReportPrograms } from '../api/useReportOptions';
import { validateReportDateRange, type ReportDateRangeErrors } from './reportDateRange';
import styles from './ReportFilters.module.css';

const t = messages.reports.filters;

/** Props for the shared start/end date fields. */
interface DateRangeFieldsProps {
  startDate: string;
  endDate: string;
  errors: ReportDateRangeErrors;
  onStartDateChange: (value: string) => void;
  onEndDateChange: (value: string) => void;
}

function DateRangeFields({
  startDate,
  endDate,
  errors,
  onStartDateChange,
  onEndDateChange,
}: DateRangeFieldsProps) {
  return (
    <>
      <TextField
        label={t.startDateLabel}
        type="date"
        value={startDate}
        error={errors.startDate}
        onChange={(event) => onStartDateChange(event.target.value)}
      />
      <TextField
        label={t.endDateLabel}
        type="date"
        value={endDate}
        error={errors.endDate}
        onChange={(event) => onEndDateChange(event.target.value)}
      />
    </>
  );
}

function positiveNumericId(value: string): number | null {
  if (!/^\d+$/.test(value)) return null;
  const id = Number(value);
  return id > 0 ? id : null;
}

function optionalDate(value: string): string | undefined {
  return value === '' ? undefined : value;
}

/** Props for the REP-01 and REP-02 program filter controls. */
export interface ProgramReportFiltersProps {
  onApply: (filters: {
    programId: number;
    startDate: string | undefined;
    endDate: string | undefined;
  }) => void;
  initialProgramId?: string;
  initialStartDate?: string;
  initialEndDate?: string;
}

/** Internal props for the presentational program filter form. */
interface ProgramReportFiltersFormProps extends ProgramReportFiltersProps {
  options: readonly SelectOption[];
  isLoading: boolean;
  isError: boolean;
  isFetching: boolean;
  onRetry: () => void;
}

function ProgramReportFiltersForm({
  onApply,
  initialProgramId = '',
  initialStartDate = '',
  initialEndDate = '',
  options,
  isLoading,
  isError,
  isFetching,
  onRetry,
}: ProgramReportFiltersFormProps) {
  const [programId, setProgramId] = useState(initialProgramId);
  const [startDate, setStartDate] = useState(initialStartDate);
  const [endDate, setEndDate] = useState(initialEndDate);
  const [errors, setErrors] = useState<ReportDateRangeErrors & { programId?: string }>({});

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: ReportDateRangeErrors & { programId?: string } = validateReportDateRange(
      startDate,
      endDate,
    );
    if (positiveNumericId(programId) === null) nextErrors.programId = t.programRequired;
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length !== 0) return;

    onApply({
      programId: positiveNumericId(programId) as number,
      startDate: optionalDate(startDate),
      endDate: optionalDate(endDate),
    });
  }

  if (isError) {
    return (
      <ErrorState
        title={t.optionsErrorTitle}
        description={t.optionsErrorDescription}
        onRetry={onRetry}
        isRetrying={isFetching}
      />
    );
  }
  if (isLoading) return <LoadingState message={t.loadingOptions} />;

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <SelectField
        label={t.programLabel}
        placeholder={t.programPlaceholder}
        options={options}
        value={programId}
        error={errors.programId}
        disabled={options.length === 0}
        onChange={(event) => setProgramId(event.target.value)}
      />
      <DateRangeFields
        startDate={startDate}
        endDate={endDate}
        errors={errors}
        onStartDateChange={setStartDate}
        onEndDateChange={setEndDate}
      />
      <div className={styles.actions}>
        <Button type="submit">{t.apply}</Button>
      </div>
    </form>
  );
}

function AdministratorProgramFilters(props: ProgramReportFiltersProps) {
  const optionsQuery = useAdminReportOptions();
  const options: SelectOption[] =
    optionsQuery.data?.programs.map((program) => ({
      value: program.id,
      label: program.name,
    })) ?? [];
  return (
    <ProgramReportFiltersForm
      {...props}
      options={options}
      isLoading={optionsQuery.isLoading}
      isError={optionsQuery.isError}
      isFetching={optionsQuery.isFetching}
      onRetry={() => void optionsQuery.refetch()}
    />
  );
}

function TrainerProgramFilters(props: ProgramReportFiltersProps) {
  const programsQuery = useTrainerReportPrograms();
  const options: SelectOption[] =
    programsQuery.data?.map((program) => ({
      value: String(program.id),
      label: program.name,
    })) ?? [];
  return (
    <ProgramReportFiltersForm
      {...props}
      options={options}
      isLoading={programsQuery.isLoading}
      isError={programsQuery.isError}
      isFetching={programsQuery.isFetching}
      onRetry={() => void programsQuery.refetch()}
    />
  );
}

/** Program filter controls for REP-01 and REP-02. */
export function ProgramReportFilters(props: ProgramReportFiltersProps) {
  const { user } = useAuth();
  if (user === null) return <LoadingState message={t.loadingOptions} />;
  return user.role === 'administrator' ? (
    <AdministratorProgramFilters {...props} />
  ) : user.role === 'trainer' ? (
    <TrainerProgramFilters {...props} />
  ) : (
    <LoadingState message={t.loadingOptions} />
  );
}

/** Props for the REP-03 reviewer and date filter controls. */
export interface ReviewerReportFiltersProps {
  onApply: (filters: {
    reviewerId: string;
    startDate: string | undefined;
    endDate: string | undefined;
  }) => void;
  initialReviewerId?: string;
  initialStartDate?: string;
  initialEndDate?: string;
}

/** Internal props for the administrator reviewer filter form. */
interface AdministratorReviewerFiltersProps extends ReviewerReportFiltersProps {
  options: readonly SelectOption[];
  isLoading: boolean;
  isError: boolean;
  isFetching: boolean;
  onRetry: () => void;
}

function AdministratorReviewerFilters({
  onApply,
  initialReviewerId = '',
  initialStartDate = '',
  initialEndDate = '',
  options,
  isLoading,
  isError,
  isFetching,
  onRetry,
}: AdministratorReviewerFiltersProps) {
  const [reviewerId, setReviewerId] = useState(initialReviewerId);
  const [startDate, setStartDate] = useState(initialStartDate);
  const [endDate, setEndDate] = useState(initialEndDate);
  const [errors, setErrors] = useState<ReportDateRangeErrors & { reviewerId?: string }>({});

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: ReportDateRangeErrors & { reviewerId?: string } = validateReportDateRange(
      startDate,
      endDate,
    );
    if (!reviewerId) nextErrors.reviewerId = t.reviewerRequired;
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length !== 0) return;
    onApply({
      reviewerId,
      startDate: optionalDate(startDate),
      endDate: optionalDate(endDate),
    });
  }

  if (isError) {
    return (
      <ErrorState
        title={t.optionsErrorTitle}
        description={t.optionsErrorDescription}
        onRetry={onRetry}
        isRetrying={isFetching}
      />
    );
  }
  if (isLoading) return <LoadingState message={t.loadingOptions} />;

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <SelectField
        label={t.reviewerLabel}
        placeholder={t.reviewerPlaceholder}
        options={options}
        value={reviewerId}
        error={errors.reviewerId}
        disabled={options.length === 0}
        onChange={(event) => setReviewerId(event.target.value)}
      />
      <DateRangeFields
        startDate={startDate}
        endDate={endDate}
        errors={errors}
        onStartDateChange={setStartDate}
        onEndDateChange={setEndDate}
      />
      <div className={styles.actions}>
        <Button type="submit">{t.apply}</Button>
      </div>
    </form>
  );
}

function TrainerReviewerFilters(props: ReviewerReportFiltersProps) {
  const { user } = useAuth();
  const adminOptions = useAdminReportOptions();
  const [startDate, setStartDate] = useState(props.initialStartDate ?? '');
  const [endDate, setEndDate] = useState(props.initialEndDate ?? '');
  const [errors, setErrors] = useState<ReportDateRangeErrors>({});
  if (user === null) return <LoadingState message={t.loadingOptions} />;

  const reviewerId = user.id;

  const trainer = adminOptions.data?.trainers?.find((t) => String(t.id) === String(reviewerId));

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validateReportDateRange(startDate, endDate);
    setErrors(nextErrors);
    if (!reviewerId || Object.keys(nextErrors).length !== 0) return;
    props.onApply({
      reviewerId,
      startDate: optionalDate(startDate),
      endDate: optionalDate(endDate),
    });
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <div className={styles.fixedReviewer}>
        <div className={styles.fixedReviewerIcon}>
          <RoundIcon icon={User} size="small" />
        </div>
        <div className={styles.fixedReviewerBody}>
          <span className={styles.fixedReviewerLabel}>{t.reviewerFixedLabel}</span>
          <span className={styles.fixedReviewerName}>{trainer?.name ?? user.email}</span>
        </div>
      </div>
      <DateRangeFields
        startDate={startDate}
        endDate={endDate}
        errors={errors}
        onStartDateChange={setStartDate}
        onEndDateChange={setEndDate}
      />
      <div className={styles.actions}>
        <Button type="submit" disabled={!reviewerId}>
          {t.apply}
        </Button>
      </div>
    </form>
  );
}

function AdministratorReviewerFiltersContainer(props: ReviewerReportFiltersProps) {
  const optionsQuery = useAdminReportOptions();
  const options: SelectOption[] =
    optionsQuery.data?.trainers.map((trainer) => ({
      value: trainer.id,
      label: trainer.name,
    })) ?? [];
  return (
    <AdministratorReviewerFilters
      {...props}
      options={options}
      isLoading={optionsQuery.isLoading}
      isError={optionsQuery.isError}
      isFetching={optionsQuery.isFetching}
      onRetry={() => void optionsQuery.refetch()}
    />
  );
}

/** Revisor filter controls for REP-03. */
export function ReviewerReportFilters(props: ReviewerReportFiltersProps) {
  const { user } = useAuth();
  if (user === null) return <LoadingState message={t.loadingOptions} />;

  if (user.role === 'trainer') return <TrainerReviewerFilters {...props} />;
  if (user.role !== 'administrator') return <LoadingState message={t.loadingOptions} />;
  return <AdministratorReviewerFiltersContainer {...props} />;
}
