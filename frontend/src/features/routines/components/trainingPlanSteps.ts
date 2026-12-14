import type {
  RoutineCompositionEntry,
  RoutineStructure,
  RoutineStructureBlock,
} from '../../../shared/types/routine';

/** One exercise to perform, numbered in the order the client does them. */
export interface PlanExerciseStep {
  kind: 'exercise';
  key: string;
  /** Position among the exercises of the plan, starting at 1. */
  number: number;
  exerciseId: number;
  sets: number | undefined;
  repetitions: number | undefined;
  restSeconds: number | undefined;
  durationSeconds: number | undefined;
  notes: string | undefined;
}

/** A step without an exercise, such as a warm-up or a rest. */
export interface PlanBlockStep {
  kind: 'block';
  key: string;
  /** Block type in upper case (`WARM_UP`, `REST`...). */
  type: string;
  durationSeconds: number | undefined;
  notes: string | undefined;
}

/** A group of steps repeated together, such as a circuit. */
export interface PlanGroupStep {
  kind: 'group';
  key: string;
  type: string;
  rounds: number | undefined;
  restBetweenRoundsSeconds: number | undefined;
  notes: string | undefined;
  steps: PlanStep[];
}

/** One step of the training plan. */
export type PlanStep = PlanExerciseStep | PlanBlockStep | PlanGroupStep;

/** Upper-case block type; the old mocks write `warmup`. */
function normalizeType(type: string): string {
  const upper = type.toUpperCase();
  return upper === 'WARMUP' ? 'WARM_UP' : upper;
}

function durationOf(block: RoutineStructureBlock): number | undefined {
  if (block.durationSec !== undefined) return block.durationSec;
  return block.durationMin === undefined ? undefined : block.durationMin * 60;
}

function byOrder(blocks: readonly RoutineStructureBlock[]): RoutineStructureBlock[] {
  return [...blocks].sort((first, second) => first.order - second.order);
}

function referencesExercise(blocks: readonly RoutineStructureBlock[]): boolean {
  return blocks.some(
    (block) => block.exerciseId !== undefined || referencesExercise(block.blocks ?? []),
  );
}

/**
 * Builds the steps of a routine's training plan.
 *
 * @remarks
 * The block structure is the richest source (warm-ups, circuits, rests), so it
 * is used when it references at least one exercise; missing sets, repetitions
 * or rest come from the composition entry of the same exercise. Otherwise the
 * plan is the composition in execution order. Groups without steps are dropped.
 *
 * @param structure - Block structure of the routine.
 * @param composition - Exercises of the routine with their sets and rest.
 */
export function buildTrainingPlan(
  structure: RoutineStructure,
  composition: readonly RoutineCompositionEntry[],
): PlanStep[] {
  let exerciseNumber = 0;

  if (!referencesExercise(structure.blocks)) {
    return [...composition]
      .sort((first, second) => first.executionOrder - second.executionOrder)
      .map((entry) => {
        exerciseNumber += 1;
        return {
          kind: 'exercise',
          key: `composition-${entry.executionOrder}-${entry.idExercise}`,
          number: exerciseNumber,
          exerciseId: entry.idExercise,
          sets: entry.sets,
          repetitions: entry.repetitions,
          restSeconds: entry.restSeconds,
          durationSeconds: undefined,
          notes: undefined,
        };
      });
  }

  const entriesByExercise = new Map(composition.map((entry) => [entry.idExercise, entry]));

  function toSteps(blocks: readonly RoutineStructureBlock[], parentKey: string): PlanStep[] {
    return byOrder(blocks).flatMap((block, index): PlanStep[] => {
      const key = `${parentKey}-${index}`;
      const type = normalizeType(block.type);

      if (block.exerciseId !== undefined) {
        const entry = entriesByExercise.get(block.exerciseId);
        exerciseNumber += 1;
        return [
          {
            kind: 'exercise',
            key,
            number: exerciseNumber,
            exerciseId: block.exerciseId,
            sets: block.sets ?? entry?.sets,
            repetitions: block.reps ?? entry?.repetitions,
            restSeconds: block.restSec ?? entry?.restSeconds,
            durationSeconds: durationOf(block),
            notes: block.notes,
          },
        ];
      }

      if (block.blocks !== undefined && block.blocks.length > 0) {
        const steps = toSteps(block.blocks, key);
        return steps.length === 0
          ? []
          : [
              {
                kind: 'group',
                key,
                type,
                rounds: block.rounds,
                restBetweenRoundsSeconds: block.restBetweenRoundsSec,
                notes: block.notes,
                steps,
              },
            ];
      }

      // A circuit with nothing inside has nothing to show.
      if (type === 'CIRCUIT') return [];

      return [
        {
          kind: 'block',
          key,
          type,
          durationSeconds: durationOf(block) ?? block.restSec,
          notes: block.notes,
        },
      ];
    });
  }

  return toSteps(structure.blocks, 'block');
}
