import { Alert } from '../../../shared/components/feedback/Alert';
import { LoadingState } from '../../../shared/components/feedback/LoadingState';
import { RoutineCreatorCardList } from './RoutineCreatorCardList';
import { messages } from '../../../shared/i18n/messages';
import type { RoutineSummary } from '../../../shared/types/routine';
import styles from './RoutineCreatorView.module.css';

const t = messages.routines.creator;

/** Props for the creator routines presentational view. */
export interface RoutineCreatorViewProps {
  /** All routines created by the authenticated trainer. */
  routines: readonly RoutineSummary[];
  /** Names of the creator trainers by id (falls back to "Entrenador #id"). */
  creatorNames: ReadonlyMap<number, string>;
  /** Names of the programs by id (falls back to "Programa #id"). */
  programNames: ReadonlyMap<number, string>;
  /** Whether the list request is in progress. */
  isLoading: boolean;
  /** Whether the list request failed. */
  hasLoadError: boolean;
  /** Whether the current user can create routines (trainer with can_generate). */
  canCreate: boolean;
}

/** Presentational screen: header, empty/loading/error states, and the card list. */
export function RoutineCreatorView({
  routines,
  creatorNames,
  programNames,
  isLoading,
  hasLoadError,
  canCreate,
}: RoutineCreatorViewProps) {
  if (!canCreate) {
    return (
      <section className={styles.view} aria-labelledby="routine-creator-title">
        <header>
          <p className={styles.eyebrow}>{messages.common.trainingEyebrow}</p>
          <h1 id="routine-creator-title" className={styles.title}>
            {t.title}
          </h1>
          <p className={styles.subtitle}>{t.subtitle}</p>
        </header>
        <Alert>{messages.auth.notAuthorized}</Alert>
      </section>
    );
  }

  if (hasLoadError) {
    return (
      <section className={styles.view} aria-labelledby="routine-creator-title">
        <header>
          <p className={styles.eyebrow}>{messages.common.trainingEyebrow}</p>
          <h1 id="routine-creator-title" className={styles.title}>
            {t.title}
          </h1>
          <p className={styles.subtitle}>{t.subtitle}</p>
        </header>
        <Alert>{t.loadError}</Alert>
      </section>
    );
  }

  return (
    <section className={styles.view} aria-labelledby="routine-creator-title">
      <header>
        <p className={styles.eyebrow}>{messages.common.trainingEyebrow}</p>
        <h1 id="routine-creator-title" className={styles.title}>
          {t.title}
        </h1>
        <p className={styles.subtitle}>{t.subtitle}</p>
      </header>

      {isLoading ? (
        <LoadingState message={t.cards.loading} />
      ) : routines.length === 0 ? (
        <div className={styles.empty}>
          <p>{t.cards.emptyTitle}</p>
          <p>{t.cards.emptyDescription}</p>
        </div>
      ) : (
        <RoutineCreatorCardList
          routines={routines}
          creatorNames={creatorNames}
          programNames={programNames}
        />
      )}
    </section>
  );
}
