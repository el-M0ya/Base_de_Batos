import { messages } from '../../shared/i18n/messages';
import type { ProgramOption } from './api/types';
import styles from './EnrolledPrograms.module.css';

const t = messages.routineAssignment.programs;

/** Props of the enrolled programs. */
export interface EnrolledProgramsProps {
  /** Programs the client is enrolled in; `undefined` while they load. */
  programs: readonly ProgramOption[] | undefined;
  /** Whether loading them failed. */
  isError: boolean;
}

/**
 * "Programas inscritos" line of the client card: one green chip per program.
 *
 * @remarks
 * Shows at a glance which routines the server will accept for this client
 * (only routines of these programs). Loading and errors are a short line of
 * text: the card should not jump or turn into a big error block.
 *
 * @param props - Component properties.
 */
export function EnrolledPrograms({ programs, isError }: EnrolledProgramsProps) {
  /** Chooses the content: error, loading, no programs, or the chips. */
  function renderContent() {
    if (isError) return <p className={styles.note}>{t.loadError}</p>;
    if (programs === undefined) return <p className={styles.note}>{t.loading}</p>;
    if (programs.length === 0) return <p className={styles.note}>{t.none}</p>;
    return (
      <ul className={styles.chips} aria-label={t.label}>
        {programs.map((program) => (
          <li key={program.id} className={styles.chip}>
            {program.name}
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className={styles.programs}>
      <span className={styles.label}>{t.label}</span>
      {renderContent()}
    </div>
  );
}
