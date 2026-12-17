import { describe, expect, it } from 'vitest';
import { validateTrainingSessionForm } from './trainingSessionForm';

describe('validateTrainingSessionForm', () => {
  it('rejects future dates', () => {
    expect(
      validateTrainingSessionForm({
        sessionDate: '2999-01-01',
        startTime: '08:00',
        endTime: '09:00',
        intensityPerceived: '5',
        completed: true,
        observations: '',
      }).sessionDate,
    ).toBeDefined();
  });
  it('requires date, start time and end time', () => {
    expect(
      validateTrainingSessionForm({
        sessionDate: '',
        startTime: '',
        endTime: '',
        intensityPerceived: '',
        completed: true,
        observations: '',
      }),
    ).toEqual({
      sessionDate: 'Selecciona la fecha del entrenamiento.',
      startTime: 'Selecciona la hora de inicio.',
      endTime: 'Selecciona la hora de finalización.',
      intensityPerceived: 'Introduce una intensidad entre 1 y 10.',
    });
  });

  it('requires intensity from 1 to 10 and end time after start time', () => {
    expect(
      validateTrainingSessionForm({
        sessionDate: '2026-12-09',
        startTime: '19:00',
        endTime: '18:00',
        intensityPerceived: '11',
        completed: false,
        observations: '',
      }),
    ).toEqual({
      endTime: 'La hora de finalización debe ser posterior a la de inicio.',
      intensityPerceived: 'Introduce una intensidad entre 1 y 10.',
    });
  });

  it('accepts the documented completed session fields', () => {
    expect(
      validateTrainingSessionForm({
        sessionDate: '2026-12-09',
        startTime: '18:00',
        endTime: '19:15',
        intensityPerceived: '8',
        completed: true,
        observations: ' Buena sesión ',
      }),
    ).toEqual({});
  });
});
