import { describe, expect, it } from 'vitest';
import { ApiError } from '../api/apiError';
import { routineSubmitErrorMessage } from './routineSubmitErrorMessage';

describe('routineSubmitErrorMessage', () => {
  it.each([
    [403, 'submit', 'Solo quien creó la rutina puede enviarla a revisión.'],
    [404, 'submit', 'La rutina ya no existe.'],
    [422, 'submit', 'Esta rutina ya no está en borrador. Actualiza la página para ver su estado.'],
    [422, 'resubmit', 'Esta rutina ya no está rechazada. Actualiza la página para ver su estado.'],
    [500, 'resubmit', 'No se pudo enviar la rutina a revisión.'],
  ] as const)('status %s when trying to %s', (status, kind, expected) => {
    expect(routineSubmitErrorMessage(new ApiError(status, 'server text'), kind)).toBe(expected);
  });

  it('reports network failures and unknown errors', () => {
    expect(routineSubmitErrorMessage(new ApiError(0, 'offline'))).toBe(
      'No se pudo conectar con el servidor.',
    );
    expect(routineSubmitErrorMessage(new Error('boom'))).toBe(
      'No se pudo enviar la rutina a revisión.',
    );
  });
});
