import type { ReactNode } from 'react';
import { EmptyState } from '../../../shared/components/feedback/EmptyState';
import { messages } from '../../../shared/i18n/messages';
import type { Exercise } from '../../exercises/api/types';
import type { RoutineStructure } from '../../../shared/types/routine';
import styles from './RoutineStructureTree.module.css';

const t = messages.routineDetail;

interface RoutineStructureTreeProps {
  structure: RoutineStructure;
  exercises: Exercise[];
}

interface BlockViewModel {
  type: string;
  order: number | undefined;
  exerciseId: string | undefined;
  sets: number | undefined;
  repetitions: number | undefined;
  restSeconds: number | undefined;
  durationSeconds: number | undefined;
  rounds: number | undefined;
  restBetweenRoundsSeconds: number | undefined;
  notes: string | undefined;
  children: unknown[];
}

function toBlockViewModel(value: unknown): BlockViewModel {
  if (typeof value !== 'object' || value === null) {
    return {
      type: '',
      order: undefined,
      exerciseId: undefined,
      sets: undefined,
      repetitions: undefined,
      restSeconds: undefined,
      durationSeconds: undefined,
      rounds: undefined,
      restBetweenRoundsSeconds: undefined,
      notes: undefined,
      children: [],
    };
  }

  const block = value;
  const rawType =
    'type' in block && typeof block.type === 'string'
      ? block.type
      : 'blockType' in block && typeof block.blockType === 'string'
        ? block.blockType
        : '';
  const upperType = rawType.toUpperCase();
  const type = upperType === 'WARMUP' ? 'WARM_UP' : upperType;
  const order =
    'order' in block && typeof block.order === 'number' && Number.isFinite(block.order)
      ? block.order
      : undefined;
  const exerciseId =
    'exerciseId' in block &&
    (typeof block.exerciseId === 'string' || typeof block.exerciseId === 'number')
      ? String(block.exerciseId)
      : undefined;
  const sets =
    'sets' in block && typeof block.sets === 'number' && Number.isFinite(block.sets)
      ? block.sets
      : undefined;
  const repetitionsValue =
    'repetitions' in block ? block.repetitions : 'reps' in block ? block.reps : undefined;
  const repetitions =
    typeof repetitionsValue === 'number' && Number.isFinite(repetitionsValue)
      ? repetitionsValue
      : undefined;
  const restSecondsValue =
    'restSeconds' in block ? block.restSeconds : 'restSec' in block ? block.restSec : undefined;
  const restSeconds =
    typeof restSecondsValue === 'number' && Number.isFinite(restSecondsValue)
      ? restSecondsValue
      : undefined;
  const durationValue =
    'durationSeconds' in block
      ? block.durationSeconds
      : 'durationSec' in block
        ? block.durationSec
        : 'durationMin' in block && typeof block.durationMin === 'number'
          ? block.durationMin * 60
          : undefined;
  const durationSeconds =
    typeof durationValue === 'number' && Number.isFinite(durationValue) ? durationValue : undefined;
  const rounds =
    'rounds' in block && typeof block.rounds === 'number' && Number.isFinite(block.rounds)
      ? block.rounds
      : undefined;
  const restBetweenRoundsValue =
    'restBetweenRoundsSec' in block ? block.restBetweenRoundsSec : undefined;
  const restBetweenRoundsSeconds =
    typeof restBetweenRoundsValue === 'number' && Number.isFinite(restBetweenRoundsValue)
      ? restBetweenRoundsValue
      : undefined;
  const notes =
    'notes' in block && typeof block.notes === 'string' && block.notes.trim() !== ''
      ? block.notes
      : undefined;
  const nestedBlocks =
    'children' in block ? block.children : 'blocks' in block ? block.blocks : undefined;
  const children = Array.isArray(nestedBlocks) ? nestedBlocks : [];

  return {
    type,
    order,
    exerciseId,
    sets,
    repetitions,
    restSeconds,
    durationSeconds,
    rounds,
    restBetweenRoundsSeconds,
    notes,
    children,
  };
}

function sortBlocks(blocks: unknown[]): BlockViewModel[] {
  return blocks
    .map((value, index) => ({ block: toBlockViewModel(value), index }))
    .sort((left, right) => {
      const leftOrder = left.block.order ?? Number.MAX_SAFE_INTEGER;
      const rightOrder = right.block.order ?? Number.MAX_SAFE_INTEGER;
      return leftOrder - rightOrder || left.index - right.index;
    })
    .map(({ block }) => block);
}

function BlockField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={styles.blockField}>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function RoutineBlockList({
  blocks,
  exercisesById,
  level,
}: {
  blocks: unknown[];
  exercisesById: Map<string, Exercise>;
  level: number;
}) {
  const sortedBlocks = sortBlocks(blocks);
  const headingLevel = Math.min(level + 2, 6);

  return (
    <ol className={styles.blockList}>
      {sortedBlocks.map((block, index) => {
        const label = t.blockTypes[block.type as keyof typeof t.blockTypes] ?? t.unknownBlock;
        const exercise = block.exerciseId
          ? (exercisesById.get(block.exerciseId) ??
            exercisesById.get(`exercise-${block.exerciseId}`))
          : undefined;
        const exerciseName =
          exercise?.name.trim() ||
          (block.exerciseId ? t.exerciseFallback(block.exerciseId) : undefined);
        const orderLabel = block.order === undefined ? t.unknownOrder : `${block.order}.`;

        return (
          <li className={styles.blockItem} key={`${block.order ?? 'unknown'}-${index}`}>
            <article className={styles.block}>
              <div className={styles.blockHeading}>
                {headingLevel === 3 ? (
                  <h3>
                    <span className={styles.order}>{orderLabel}</span> <span>{label}</span>
                  </h3>
                ) : headingLevel === 4 ? (
                  <h4>
                    <span className={styles.order}>{orderLabel}</span> <span>{label}</span>
                  </h4>
                ) : headingLevel === 5 ? (
                  <h5>
                    <span className={styles.order}>{orderLabel}</span> <span>{label}</span>
                  </h5>
                ) : (
                  <h6>
                    <span className={styles.order}>{orderLabel}</span> <span>{label}</span>
                  </h6>
                )}
              </div>

              <dl className={styles.blockFields}>
                {exerciseName !== undefined && (
                  <BlockField label={t.fields.exercise}>{exerciseName}</BlockField>
                )}
                {block.sets !== undefined && (
                  <BlockField label={t.fields.sets}>{t.setsValue(block.sets)}</BlockField>
                )}
                {block.repetitions !== undefined && (
                  <BlockField label={t.fields.repetitions}>
                    {t.repetitionsValue(block.repetitions)}
                  </BlockField>
                )}
                {block.durationSeconds !== undefined && (
                  <BlockField label={t.fields.duration}>
                    {t.seconds(block.durationSeconds)}
                  </BlockField>
                )}
                {block.rounds !== undefined && (
                  <BlockField label={t.fields.rounds}>{t.roundsValue(block.rounds)}</BlockField>
                )}
                {block.restBetweenRoundsSeconds !== undefined && (
                  <BlockField label={t.fields.restBetweenRounds}>
                    {t.seconds(block.restBetweenRoundsSeconds)}
                  </BlockField>
                )}
                {block.restSeconds !== undefined && (
                  <BlockField label={t.fields.rest}>{t.seconds(block.restSeconds)}</BlockField>
                )}
                {block.notes !== undefined && (
                  <BlockField label={t.fields.notes}>{block.notes}</BlockField>
                )}
              </dl>

              {block.children.length > 0 && (
                <RoutineBlockList
                  blocks={block.children}
                  exercisesById={exercisesById}
                  level={level + 1}
                />
              )}
            </article>
          </li>
        );
      })}
    </ol>
  );
}

/** Recursively presents routine blocks in their declared order and hierarchy. */
export function RoutineStructureTree({ structure, exercises }: RoutineStructureTreeProps) {
  const exercisesById = new Map(exercises.map((exercise) => [exercise.id, exercise]));

  return (
    <section className={styles.panel} aria-labelledby="routine-structure-heading">
      <h2 id="routine-structure-heading">{t.sections.structure}</h2>
      {structure.blocks.length === 0 ? (
        <EmptyState title={t.emptyStructureTitle} description={t.emptyStructureDescription} />
      ) : (
        <div className={styles.tree}>
          <RoutineBlockList blocks={structure.blocks} exercisesById={exercisesById} level={1} />
        </div>
      )}
    </section>
  );
}
