import { useId } from 'react';
import { messages } from '../../../shared/i18n/messages';
import type { ProgramMuscleGroup } from '../api/types';
import styles from './MuscleGroupTags.module.css';

const t = messages.routineGeneration.form;

/** Props of the program's muscle-group block. */
export interface MuscleGroupTagsProps {
  /** Groups covered by the selected program; `undefined` until loaded. */
  groups: readonly ProgramMuscleGroup[] | undefined;
  /** Whether the groups are being loaded. */
  isLoading: boolean;
  /** Whether loading the groups failed. */
  isError: boolean;
}

/** Body of the block: loading text, error, empty warning or the tags. */
function TagsContent({ groups, isLoading, isError }: MuscleGroupTagsProps) {
  if (isLoading) return <p className={styles.note}>{t.muscleGroupsLoading}</p>;
  if (isError || groups === undefined) {
    return <p className={styles.error}>{t.muscleGroupsError}</p>;
  }
  if (groups.length === 0) return <p className={styles.warning}>{t.noMuscleGroups}</p>;
  return (
    <ul className={styles.tags}>
      {groups.map((group) => (
        <li key={group.id} className={styles.tag}>
          {group.name}
        </li>
      ))}
    </ul>
  );
}

/**
 * Read-only muscle groups of the selected program (RF-20).
 *
 * @remarks
 * The trainer cannot edit them here: the routine must cover exactly what the
 * program covers, so they are shown only to explain what will be generated.
 * A program without groups gets a warning, because the backend refuses to
 * generate for it.
 *
 * @param props - Muscle-group block properties.
 */
export function MuscleGroupTags(props: MuscleGroupTagsProps) {
  const titleId = useId();
  return (
    <section className={styles.block} aria-labelledby={titleId}>
      <h2 id={titleId} className={styles.title}>
        {t.muscleGroups}
      </h2>
      <TagsContent {...props} />
    </section>
  );
}
