import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../shared/api/apiError';
import { exerciseErrorMessage } from './exerciseErrorMessage';

describe('exerciseErrorMessage', () => {
  it('names the existing exercise on a duplicate', () => {
    const error = new ApiError(409, 'duplicate', 'EXERCISE_DUPLICATE', {
      resource: 'exercise',
      existing: { id_exercise: 1, name: 'Press de banca' },
    });

    expect(exerciseErrorMessage(error, 'create')).toBe(
      'Ya existe «Press de banca» en ese grupo muscular. Usa otro nombre u otro grupo.',
    );
  });

  it('uses the generic duplicate text when the name is missing', () => {
    expect(exerciseErrorMessage(new ApiError(409, 'duplicate'), 'create')).toBe(
      'Ya existe un ejercicio con ese nombre en ese grupo muscular.',
    );
  });

  it.each([
    ['create', 403, undefined, 'Solo los entrenadores pueden registrar ejercicios.'],
    ['reclassify', 403, undefined, 'No tienes permiso para reclasificar este ejercicio.'],
    ['create', 404, 'MUSCLE_GROUP_NOT_FOUND', 'El grupo muscular seleccionado ya no existe.'],
    ['reclassify', 404, 'EXERCISE_NOT_FOUND', 'El ejercicio ya no existe.'],
    ['create', 422, 'VALIDATION_ERROR', 'Revisa los datos del ejercicio.'],
    ['create', 500, 'INTERNAL_ERROR', 'No se pudo registrar el ejercicio.'],
    ['reclassify', 500, undefined, 'No se pudo actualizar el ejercicio.'],
    [
      'delete',
      409,
      'BUSINESS_RULE_VIOLATION',
      'No puedes eliminar este ejercicio porque está usado en rutinas.',
    ],
    ['delete', 404, 'EXERCISE_NOT_FOUND', 'El ejercicio ya no existe.'],
    ['delete', 403, 'PERMISSION_DENIED', 'Solo un administrador puede eliminar ejercicios.'],
    ['delete', 500, undefined, 'No se pudo eliminar el ejercicio.'],
  ] as const)('%s, status %s, code %s', (action, status, code, expected) => {
    expect(exerciseErrorMessage(new ApiError(status, 'server text', code), action)).toBe(expected);
  });

  it('reports network failures and unknown errors', () => {
    expect(exerciseErrorMessage(new ApiError(0, 'offline'), 'create')).toBe(
      'No se pudo conectar con el servidor.',
    );
    expect(exerciseErrorMessage(new Error('boom'), 'create')).toBe(
      'No se pudo registrar el ejercicio.',
    );
  });
});
