import { trainingSessionApi } from './trainingSessionApi';
import { trainingSessionApiMock } from './trainingSessionApi.mock';
import type { TrainingSessionApi } from './types';

/** Selects the real or in-memory training-session API. */
export function getTrainingSessionApi(): TrainingSessionApi {
  return import.meta.env.VITE_API_MODE === 'real' ? trainingSessionApi : trainingSessionApiMock;
}
