import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { Alert } from '../../../shared/components/feedback/Alert';
import { Button } from '../../../shared/components/forms/Button';
import { EmptyState } from '../../../shared/components/feedback/EmptyState';
import { ErrorState } from '../../../shared/components/feedback/ErrorState';
import { LoadingState } from '../../../shared/components/feedback/LoadingState';
import { PHONE_MEDIA_QUERY, useMediaQuery } from '../../../shared/hooks/useMediaQuery';
import { messages } from '../../../shared/i18n/messages';
import type { AuthorizationFilter, TrainerAuthorization } from '../api/types';
import { useAuthorizations, useProgramAccessOptions } from '../api/useProgramAccess';
import styles from '../components/ProgramAccessView.module.css';
import { AuthorizationCardList } from './AuthorizationCardList';
import { AuthorizationDialog, type AuthorizationSaveKind } from './AuthorizationDialog';
import { AuthorizationFilters } from './AuthorizationFilters';
import { AuthorizationTable } from './AuthorizationTable';
import { DeleteAuthorizationDialog } from './DeleteAuthorizationDialog';

const t = messages.programAccess.authorizations;

/** Form dialog state: closed, creating, or editing one authorization. */
type FormState =
  { mode: 'closed' } | { mode: 'create' } | { mode: 'edit'; authorization: TrainerAuthorization };

/**
 * Administrator screen of trainer authorizations (RF-16, E5-05).
 *
 * @remarks
 * Lists the authorizations with trainer and program filters, and lets the
 * administrator create, edit and delete them. Phones get one card per
 * authorization instead of the table. Each change refreshes the list
 * through the hooks' cache invalidation. The route is administrator-only;
 * see `docs/frontend/program-access.md` for the pending confirmation of that
 * assumption.
 */
export function AuthorizationsView() {
  const [trainerId, setTrainerId] = useState('');
  const [programId, setProgramId] = useState('');
  const filter = useMemo<AuthorizationFilter>(
    () => ({
      ...(trainerId === '' ? {} : { trainerId }),
      ...(programId === '' ? {} : { programId }),
    }),
    [trainerId, programId],
  );
  const isFiltered = trainerId !== '' || programId !== '';
  const isPhone = useMediaQuery(PHONE_MEDIA_QUERY);

  const optionsQuery = useProgramAccessOptions();
  const authorizationsQuery = useAuthorizations(filter);
  const [form, setForm] = useState<FormState>({ mode: 'closed' });
  const [deleting, setDeleting] = useState<TrainerAuthorization>();
  const [successMessage, setSuccessMessage] = useState<string>();

  /** Opens the create form and clears the previous confirmation. */
  function openCreate() {
    setSuccessMessage(undefined);
    setForm({ mode: 'create' });
  }

  /** Opens the edit form of an authorization. */
  function openEdit(authorization: TrainerAuthorization) {
    setSuccessMessage(undefined);
    setForm({ mode: 'edit', authorization });
  }

  /** Opens the delete confirmation of an authorization. */
  function openDelete(authorization: TrainerAuthorization) {
    setSuccessMessage(undefined);
    setDeleting(authorization);
  }

  /** Closes the form and confirms what was saved. */
  function handleSaved(kind: AuthorizationSaveKind) {
    setForm({ mode: 'closed' });
    setSuccessMessage(kind === 'created' ? t.created : t.updated);
  }

  /** Closes the confirmation and confirms the deletion. */
  function handleDeleted() {
    setDeleting(undefined);
    setSuccessMessage(t.deleted);
  }

  /** Chooses what the list area shows: error, loading, empty state or data. */
  function renderAuthorizations() {
    if (authorizationsQuery.isError) {
      return (
        <ErrorState
          title={t.loadErrorTitle}
          description={t.loadErrorDescription}
          onRetry={() => void authorizationsQuery.refetch()}
          isRetrying={authorizationsQuery.isFetching}
        />
      );
    }
    if (authorizationsQuery.data === undefined) return <LoadingState message={t.loading} />;
    if (authorizationsQuery.data.length === 0) {
      return isFiltered ? (
        <EmptyState title={t.emptyFilteredTitle} description={t.emptyFilteredDescription} />
      ) : (
        <EmptyState title={t.emptyTitle} description={t.emptyDescription} />
      );
    }
    return (
      <section className={styles.content} aria-label={t.listLabel}>
        {isPhone ? (
          <AuthorizationCardList
            authorizations={authorizationsQuery.data}
            onEdit={openEdit}
            onDelete={openDelete}
          />
        ) : (
          <AuthorizationTable
            authorizations={authorizationsQuery.data}
            onEdit={openEdit}
            onDelete={openDelete}
          />
        )}
      </section>
    );
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>{messages.common.adminEyebrow}</p>
          <h1 className={styles.title}>{t.title}</h1>
          <p className={styles.subtitle}>{t.subtitle}</p>
        </div>
        <Button icon={<Plus size={18} aria-hidden="true" />} onClick={openCreate}>
          {t.createButton}
        </Button>
      </header>

      {successMessage !== undefined && (
        <Alert variant="success" onDismiss={() => setSuccessMessage(undefined)}>
          {successMessage}
        </Alert>
      )}

      <AuthorizationFilters
        options={optionsQuery.data}
        trainerId={trainerId}
        programId={programId}
        onTrainerChange={setTrainerId}
        onProgramChange={setProgramId}
      />

      {renderAuthorizations()}

      <AuthorizationDialog
        isOpen={form.mode !== 'closed'}
        authorization={form.mode === 'edit' ? form.authorization : undefined}
        onClose={() => setForm({ mode: 'closed' })}
        onSaved={handleSaved}
      />
      <DeleteAuthorizationDialog
        authorization={deleting}
        onClose={() => setDeleting(undefined)}
        onDeleted={handleDeleted}
      />
    </main>
  );
}
