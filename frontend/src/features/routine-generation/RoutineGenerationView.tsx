import { useId } from 'react';
import { Lock } from 'lucide-react';
import { Alert } from '../../shared/components/feedback/Alert';
import { EmptyState } from '../../shared/components/feedback/EmptyState';
import { ErrorState } from '../../shared/components/feedback/ErrorState';
import { LoadingState } from '../../shared/components/feedback/LoadingState';
import { messages } from '../../shared/i18n/messages';
import type { GenerationPrograms } from './api/useRoutineGeneration';
import {
  GeneratedRoutineCard,
  type GeneratedRoutineCardProps,
} from './components/GeneratedRoutineCard';
import { RoutineGenerationForm, type RoutineGenerationFormProps } from './RoutineGenerationForm';
import styles from './RoutineGenerationView.module.css';

const t = messages.routineGeneration;

/** Props of the generation screen. */
export interface RoutineGenerationViewProps {
  /** Programs the trainer may pick; `undefined` while loading. */
  programs: GenerationPrograms | undefined;
  /** Whether loading the programs failed. */
  programsError: boolean;
  /** Loads the programs again after a failure. */
  onRetryPrograms: () => void;
  /** Whether that retry is running. */
  isRetryingPrograms: boolean;
  /** Everything the form needs except the program list, which comes from `programs`. */
  form: Omit<RoutineGenerationFormProps, 'programs' | 'programsVerified'>;
  /** Message of the last failed generation, shown above the form. */
  generationError: string | undefined;
  /** Hides that message. */
  onDismissError: () => void;
  /** Generated routine to show instead of the form. */
  result: GeneratedRoutineCardProps | undefined;
}

/**
 * Trainer screen to generate a routine (E6-04; RF-20, RF-21).
 *
 * @remarks
 * Presentational: `RoutineGenerationPage` loads the data and owns the state.
 * Shows one main block at a time: the load error, the loading state, the
 * "no programs" notice, the result card (which replaces the form) or the
 * form with the last generation error above it.
 *
 * @param props - Screen properties.
 */
export function RoutineGenerationView({
  programs,
  programsError,
  onRetryPrograms,
  isRetryingPrograms,
  form,
  generationError,
  onDismissError,
  result,
}: RoutineGenerationViewProps) {
  const titleId = useId();

  /** Chooses the block under the header. */
  function renderContent() {
    if (programsError) {
      return (
        <ErrorState
          title={t.programsErrorTitle}
          description={t.programsErrorDescription}
          onRetry={onRetryPrograms}
          isRetrying={isRetryingPrograms}
        />
      );
    }
    if (programs === undefined) return <LoadingState message={t.loadingPrograms} />;
    if (programs.programs.length === 0) {
      return (
        <EmptyState
          title={t.noProgramsTitle}
          description={t.noProgramsDescription}
          icon={<Lock size={24} />}
        />
      );
    }
    if (result !== undefined) return <GeneratedRoutineCard {...result} />;
    return (
      <>
        {generationError !== undefined && (
          <Alert onDismiss={onDismissError}>{generationError}</Alert>
        )}
        <RoutineGenerationForm
          {...form}
          programs={programs.programs}
          programsVerified={programs.verified}
        />
      </>
    );
  }

  return (
    <section className={styles.page} aria-labelledby={titleId}>
      <header>
        <p className={styles.eyebrow}>{t.eyebrow}</p>
        <h1 id={titleId} className={styles.title}>
          {t.title}
        </h1>
        <p className={styles.subtitle}>{t.subtitle}</p>
      </header>
      {renderContent()}
    </section>
  );
}
