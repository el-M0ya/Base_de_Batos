import type { RoutineExerciseType } from '../types/routine';
import { messages } from './messages';

/**
 * Whether a value is one of the known exercise types.
 *
 * @param type - Type as the backend sends it.
 */
export function isKnownExerciseType(type: string): type is RoutineExerciseType {
  return type in messages.exerciseTypes;
}

/**
 * Readable name of an exercise type ("fuerza" → "Fuerza").
 *
 * @param type - Type as the backend sends it.
 * @returns The Spanish label, or the value itself when the type is unknown.
 */
export function exerciseTypeName(type: string): string {
  return isKnownExerciseType(type) ? messages.exerciseTypes[type] : type;
}
