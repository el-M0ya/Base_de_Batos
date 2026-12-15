import type { RoutineExerciseType, RoutineTargetIntensity } from '../types/routine';

/** Muscle group covered by a demo program. */
export interface DemoMuscleGroup {
  /** Muscle-group identifier. */
  id: number;
  /** Name shown in the program's tags. */
  name: string;
}

/** Exercise the routine-generation mock can pick. */
export interface DemoExercise {
  /** Exercise identifier, as referenced by a routine's composition. */
  id: number;
  /** Exercise name. */
  name: string;
  /** Type counted against the requested proportions. */
  type: RoutineExerciseType;
  /** Intensity the generator prefers when it matches the target. */
  intensity: RoutineTargetIntensity;
  /** Muscle group the exercise works. */
  muscleGroupId: number;
}

/** Every demo muscle group; the exercises mock offers them in its classification form. */
export const DEMO_MUSCLE_GROUPS: readonly DemoMuscleGroup[] = [
  { id: 1, name: 'Pecho' },
  { id: 2, name: 'Espalda' },
  { id: 3, name: 'Piernas' },
  { id: 4, name: 'Core' },
];

/**
 * Muscle groups covered by each program of the routine mock.
 *
 * @remarks
 * Keys are the program ids of `routines.mock.ts`. Program 3 covers none, so
 * the demo shows how the form handles a program it cannot generate for.
 */
export const DEMO_PROGRAM_MUSCLE_GROUPS: Readonly<Record<number, readonly DemoMuscleGroup[]>> = {
  1: [
    { id: 1, name: 'Pecho' },
    { id: 2, name: 'Espalda' },
    { id: 3, name: 'Piernas' },
  ],
  2: [
    { id: 3, name: 'Piernas' },
    { id: 4, name: 'Core' },
  ],
  3: [],
};

/**
 * Exercise catalog of every demo mock.
 *
 * @remarks
 * The generation mock picks from it, the demo routines reference its ids, and
 * the exercises mock (Ejercicios screen, routine detail) starts with it, so a
 * routine's exercises always have a name. It has
 * only two flexibility exercises: asking for more shows the "not enough
 * exercises of a type" error (CA-06).
 */
export const DEMO_EXERCISES: readonly DemoExercise[] = [
  {
    id: 101,
    name: 'Press de banca con barra',
    type: 'fuerza',
    intensity: 'alto',
    muscleGroupId: 1,
  },
  {
    id: 102,
    name: 'Press inclinado con mancuernas',
    type: 'fuerza',
    intensity: 'medio',
    muscleGroupId: 1,
  },
  { id: 103, name: 'Remo con barra', type: 'fuerza', intensity: 'medio', muscleGroupId: 2 },
  { id: 104, name: 'Dominadas asistidas', type: 'fuerza', intensity: 'bajo', muscleGroupId: 2 },
  { id: 105, name: 'Sentadilla trasera', type: 'fuerza', intensity: 'alto', muscleGroupId: 3 },
  {
    id: 106,
    name: 'Zancadas con mancuernas',
    type: 'fuerza',
    intensity: 'medio',
    muscleGroupId: 3,
  },
  {
    id: 107,
    name: 'Intervalos en remo ergómetro',
    type: 'cardio',
    intensity: 'alto',
    muscleGroupId: 2,
  },
  { id: 108, name: 'Saltos al cajón', type: 'cardio', intensity: 'alto', muscleGroupId: 3 },
  { id: 109, name: 'Bicicleta estática', type: 'cardio', intensity: 'bajo', muscleGroupId: 3 },
  {
    id: 110,
    name: 'Estiramiento de pectoral en pared',
    type: 'flexibilidad',
    intensity: 'bajo',
    muscleGroupId: 1,
  },
  {
    id: 111,
    name: 'Movilidad de cadera',
    type: 'flexibilidad',
    intensity: 'bajo',
    muscleGroupId: 3,
  },
  { id: 112, name: 'Plancha frontal', type: 'fuerza', intensity: 'medio', muscleGroupId: 4 },
];
