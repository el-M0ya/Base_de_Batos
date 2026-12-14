import { describe, expect, it } from 'vitest';
import type { RoutineCompositionEntry } from '../../../shared/types/routine';
import { buildTrainingPlan } from './trainingPlanSteps';

const composition: RoutineCompositionEntry[] = [
  { idExercise: 2, executionOrder: 2, sets: 4, repetitions: 8, restSeconds: 90 },
  { idExercise: 1, executionOrder: 1, sets: 3, repetitions: 12, restSeconds: 60 },
];

describe('buildTrainingPlan', () => {
  it('uses the composition in execution order when the structure has no exercises', () => {
    const plan = buildTrainingPlan(
      { blocks: [{ type: 'warmup', order: 1, durationMin: 5 }] },
      composition,
    );

    expect(plan.map((step) => step.kind === 'exercise' && step.exerciseId)).toEqual([1, 2]);
    expect(plan[0]).toMatchObject({ number: 1, sets: 3, repetitions: 12, restSeconds: 60 });
  });

  it('follows the structure: warm-up, circuit with numbered exercises, and rest', () => {
    const plan = buildTrainingPlan(
      {
        blocks: [
          { type: 'rest', order: 3, durationSec: 120 },
          { type: 'warmup', order: 1, durationMin: 8 },
          {
            type: 'circuit',
            order: 2,
            rounds: 3,
            restBetweenRoundsSec: 60,
            blocks: [
              { type: 'set', order: 2, exerciseId: 2 },
              { type: 'set', order: 1, exerciseId: 1, sets: 5, reps: 5, restSec: 120 },
            ],
          },
        ],
      },
      composition,
    );

    expect(plan[0]).toMatchObject({ kind: 'block', type: 'WARM_UP', durationSeconds: 480 });
    expect(plan[1]).toMatchObject({ kind: 'group', type: 'CIRCUIT', rounds: 3 });
    expect(plan[2]).toMatchObject({ kind: 'block', type: 'REST', durationSeconds: 120 });

    const circuit = plan[1];
    if (circuit?.kind !== 'group') throw new Error('expected a group');
    // The structure's own values win; missing ones come from the composition.
    expect(circuit.steps).toMatchObject([
      { number: 1, exerciseId: 1, sets: 5, repetitions: 5, restSeconds: 120 },
      { number: 2, exerciseId: 2, sets: 4, repetitions: 8, restSeconds: 90 },
    ]);
  });

  it('drops circuits without steps', () => {
    const plan = buildTrainingPlan(
      {
        blocks: [
          { type: 'SET', order: 1, exerciseId: 1 },
          { type: 'CIRCUIT', order: 2, rounds: 2, blocks: [] },
        ],
      },
      composition,
    );

    expect(plan).toHaveLength(1);
  });
});
