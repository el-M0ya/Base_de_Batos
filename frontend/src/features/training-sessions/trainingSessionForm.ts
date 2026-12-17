import { messages } from '../../shared/i18n/messages';

/** Values controlled by the training-session form. */
export interface TrainingSessionFormValues {
  sessionDate: string;
  startTime: string;
  endTime: string;
  intensityPerceived: string;
  completed: boolean;
  observations: string;
}

/** Validation errors keyed by form field. */
export type TrainingSessionFormErrors = Partial<
  Record<'sessionDate' | 'startTime' | 'endTime' | 'intensityPerceived', string>
>;

/** Calendar date in the browser time zone, ready for a date input. */
export function todayLocal(now = new Date()): string {
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

/** Validates the fields documented by the training-session backend contract. */
export function validateTrainingSessionForm(
  values: TrainingSessionFormValues,
): TrainingSessionFormErrors {
  const t = messages.trainingSessions;
  const errors: TrainingSessionFormErrors = {};

  if (values.sessionDate.trim() === '') {
    errors.sessionDate = t.dateRequired;
  } else if (values.sessionDate > todayLocal()) {
    errors.sessionDate = 'La fecha no puede ser futura.';
  }
  if (values.startTime.trim() === '') {
    errors.startTime = t.startRequired;
  }
  if (values.endTime.trim() === '') {
    errors.endTime = t.endRequired;
  } else if (values.startTime.trim() !== '' && values.endTime.trim() <= values.startTime.trim()) {
    errors.endTime = t.endAfterStart;
  }

  const intensity = Number(values.intensityPerceived);
  if (
    values.intensityPerceived.trim() === '' ||
    !Number.isInteger(intensity) ||
    intensity < 1 ||
    intensity > 10
  ) {
    errors.intensityPerceived = t.intensityRequired;
  }

  return errors;
}
