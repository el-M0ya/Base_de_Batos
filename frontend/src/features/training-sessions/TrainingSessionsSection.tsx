import { useState, type FormEvent } from 'react';
import { CircleCheck, CircleX } from 'lucide-react';
import { Button } from '../../shared/components/forms/Button';
import { EmptyState } from '../../shared/components/feedback/EmptyState';
import { ErrorState } from '../../shared/components/feedback/ErrorState';
import { LoadingState } from '../../shared/components/feedback/LoadingState';
import { StatusBadge } from '../../shared/components/badges/StatusBadge';
import { TextArea } from '../../shared/components/forms/TextArea';
import { TextField } from '../../shared/components/forms/TextField';
import { formatDate } from '../../shared/i18n/formatDate';
import { messages } from '../../shared/i18n/messages';
import type { UserRole } from '../../shared/types/roles';
import { useRegisterTrainingSession, useTrainingSessionHistory } from './api/useTrainingSessions';
import type { TrainingSession } from './api/types';
import {
  validateTrainingSessionForm,
  type TrainingSessionFormErrors,
  type TrainingSessionFormValues,
  todayLocal,
} from './trainingSessionForm';
import styles from './TrainingSessionsSection.module.css';

const t = messages.trainingSessions;

/** Props for the client training-session section. */
export interface TrainingSessionsSectionProps {
  assignmentId: string | number | null | undefined;
  role?: UserRole | undefined;
  assignmentStatus?: 'loading' | 'error' | 'ready' | undefined;
  onAssignmentRetry?: (() => void) | undefined;
  isAssignmentRetrying?: boolean | undefined;
}

const EMPTY_FORM: TrainingSessionFormValues = {
  sessionDate: '',
  startTime: '',
  endTime: '',
  intensityPerceived: '',
  completed: false,
  observations: '',
};

/** Displays and registers training sessions for the active assignment. */
export function TrainingSessionsSection({
  assignmentId,
  role,
  assignmentStatus = 'ready',
  onAssignmentRetry,
  isAssignmentRetrying = false,
}: TrainingSessionsSectionProps) {
  const allowedAssignmentId = role !== undefined && role !== 'client' ? null : assignmentId;
  const history = useTrainingSessionHistory(allowedAssignmentId);
  const registration = useRegisterTrainingSession(allowedAssignmentId);
  const [values, setValues] = useState<TrainingSessionFormValues>(EMPTY_FORM);
  const [errors, setErrors] = useState<TrainingSessionFormErrors>({});
  const [success, setSuccess] = useState(false);

  if (role !== undefined && role !== 'client') return null;

  if (assignmentStatus === 'loading') {
    return (
      <section className={styles.section} aria-labelledby="training-sessions-title">
        <h2 id="training-sessions-title">{t.sectionTitle}</h2>
        <LoadingState message={t.loadingAssignment} />
      </section>
    );
  }

  if (assignmentStatus === 'error') {
    return (
      <section className={styles.section} aria-labelledby="training-sessions-title">
        <h2 id="training-sessions-title">{t.sectionTitle}</h2>
        <ErrorState
          title={t.assignmentErrorTitle}
          onRetry={onAssignmentRetry}
          isRetrying={isAssignmentRetrying}
        />
      </section>
    );
  }

  if (assignmentId === null || assignmentId === undefined || String(assignmentId).trim() === '') {
    return (
      <section className={styles.section} aria-labelledby="training-sessions-title">
        <h2 id="training-sessions-title">{t.sectionTitle}</h2>
        <EmptyState title={t.noAssignmentTitle} description={t.noAssignmentDescription} />
      </section>
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSuccess(false);

    const nextErrors = validateTrainingSessionForm(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    try {
      const observations = values.observations.trim();
      await registration.mutateAsync({
        sessionDate: values.sessionDate,
        startTime: values.startTime,
        endTime: values.endTime,
        intensityPerceived: Number(values.intensityPerceived),
        completed: values.completed,
        ...(observations === '' ? {} : { observations }),
      });
      setValues(EMPTY_FORM);
      setSuccess(true);
    } catch {
      // The mutation exposes the server error through its TanStack Query state.
    }
  }

  return (
    <section className={styles.section} aria-labelledby="training-sessions-title">
      <div className={styles.heading}>
        <h2 id="training-sessions-title">{t.sectionTitle}</h2>
      </div>

      <div className={styles.grid}>
        <section className={styles.formPanel} aria-labelledby="session-registration-title">
          <h3 id="session-registration-title">{t.registerTitle}</h3>
          <form className={styles.form} onSubmit={(event) => void handleSubmit(event)} noValidate>
            <TextField
              label={t.dateLabel}
              type="date"
              max={todayLocal()}
              value={values.sessionDate}
              onChange={(event) => {
                const sessionDate = event.currentTarget.value;
                setValues((current) => ({ ...current, sessionDate }));
              }}
              error={errors.sessionDate}
              required
            />
            <div className={styles.timeGrid}>
              <TextField
                label={t.startLabel}
                type="time"
                value={values.startTime}
                onChange={(event) => {
                  const startTime = event.currentTarget.value;
                  setValues((current) => ({ ...current, startTime }));
                }}
                error={errors.startTime}
                required
              />
              <TextField
                label={t.endLabel}
                type="time"
                value={values.endTime}
                onChange={(event) => {
                  const endTime = event.currentTarget.value;
                  setValues((current) => ({ ...current, endTime }));
                }}
                error={errors.endTime}
                required
              />
            </div>
            <TextField
              label={t.intensityLabel}
              type="number"
              inputMode="numeric"
              min={1}
              max={10}
              step={1}
              value={values.intensityPerceived}
              onChange={(event) => {
                const intensityPerceived = event.currentTarget.value;
                setValues((current) => ({
                  ...current,
                  intensityPerceived,
                }));
              }}
              error={errors.intensityPerceived}
              required
            />
            <TextArea
              label={t.observationsLabel}
              value={values.observations}
              maxLength={5000}
              onChange={(event) => {
                const observations = event.currentTarget.value;
                setValues((current) => ({
                  ...current,
                  observations,
                }));
              }}
              rows={4}
            />
            <label className={styles.completed}>
              <input
                type="checkbox"
                checked={values.completed}
                onChange={(event) => {
                  const completed = event.currentTarget.checked;
                  setValues((current) => ({ ...current, completed }));
                }}
              />
              <span>{t.completedLabel}</span>
            </label>

            {registration.isError && (
              <div className={styles.serverError} role="alert">
                <strong>{t.serverErrorTitle}</strong>
                <span>{registration.error?.message}</span>
              </div>
            )}
            {success && (
              <p className={styles.success} role="status">
                {t.success}
              </p>
            )}
            <Button type="submit" isLoading={registration.isPending} fullWidth>
              {registration.isPending ? t.registering : t.registerButton}
            </Button>
          </form>
        </section>

        <section className={styles.history} aria-labelledby="session-history-title">
          <h3 id="session-history-title">{t.historyTitle}</h3>
          {history.isLoading ? (
            <LoadingState message={t.loadingHistory} />
          ) : history.isError ? (
            <ErrorState
              title={t.historyErrorTitle}
              onRetry={() => void history.refetch()}
              isRetrying={history.isFetching}
            />
          ) : history.data?.length === 0 ? (
            <EmptyState title={t.emptyTitle} description={t.emptyDescription} />
          ) : (
            <SessionList sessions={history.data ?? []} />
          )}
        </section>
      </div>
    </section>
  );
}

/** Renders sessions newest first without mutating the query result. */
function SessionList({ sessions }: { sessions: readonly TrainingSession[] }) {
  const ordered = [...sessions].sort((left, right) =>
    `${right.sessionDate}T${right.startTime}`.localeCompare(
      `${left.sessionDate}T${left.startTime}`,
    ),
  );

  return (
    <ul className={styles.sessionList} aria-label={t.historyLabel}>
      {ordered.map((session) => (
        <li className={styles.session} key={session.id}>
          <div className={styles.sessionHeader}>
            <time dateTime={session.sessionDate}>{formatDate(session.sessionDate)}</time>
            <StatusBadge
              tone={session.completed ? 'success' : 'warning'}
              icon={session.completed ? CircleCheck : CircleX}
            >
              {session.completed ? t.completed : t.incomplete}
            </StatusBadge>
          </div>
          <dl className={styles.sessionDetails}>
            <div>
              <dt>{t.startLabel}</dt>
              <dd>
                {session.startTime}–{session.endTime}
              </dd>
            </div>
            <div>
              <dt>{t.intensityLabel}</dt>
              <dd>
                {session.intensityPerceived === null
                  ? t.intensityUnknown
                  : t.intensityValue(session.intensityPerceived)}
              </dd>
            </div>
          </dl>
          {session.observations !== undefined && (
            <p className={styles.observations}>{session.observations}</p>
          )}
        </li>
      ))}
    </ul>
  );
}
