import { httpClient } from '../../shared/api/httpClient';
import type {
  EntityId,
  AuthorizedRoutineProgram,
  RoutineApi,
  RoutineBlock,
  RoutineBlockBase,
  RoutineDetail,
  RoutineGenerationParameters,
  RoutineIntensityLevel,
  RoutineStatus,
  RoutineStructure,
  RoutineSummary,
} from './types';

const ROUTINES_ENDPOINT = '/routines';
const TRAINING_PROGRAMS_ENDPOINT = '/training-programs';

interface RawRoutineSummary {
  id_routine: EntityId;
  id_workout_program: EntityId;
  id_trainer_creator: EntityId;
  creation_date: string;
  status: string;
}

interface RawAuthorizedProgram {
  id_workout_program: EntityId;
  name: string;
}

interface RawRoutineParameters {
  total_exercises: number;
  intensity_level: string;
  cardio_ratio: string;
  strength_ratio: string;
  flexibility_ratio: string;
  covered_muscle_group_ids: EntityId[];
}

interface RawRoutineComposition {
  id_exercise: EntityId;
  execution_order: number;
  sets: number;
  repetitions: number;
  rest_seconds: number;
}

interface RawRoutineBlock {
  block_type: string;
  order: number;
  children: RawRoutineBlock[];
  id_exercise?: EntityId;
  sets?: number;
  repetitions?: number;
  rest_seconds?: number;
  duration_seconds?: number;
  notes?: string | null;
}

interface RawRoutineDetail extends RawRoutineSummary {
  parameters: RawRoutineParameters;
  composition: RawRoutineComposition[];
  structure: { blocks: RawRoutineBlock[] };
}

function requireIdentifier(value: EntityId | undefined, field: string): string {
  if (value === undefined || value === '') {
    throw new Error(`La respuesta de rutinas no contiene ${field}.`);
  }
  return String(value);
}

function requireNumber(value: number | undefined, field: string): number {
  if (value === undefined) {
    throw new Error(`La respuesta de rutinas no contiene ${field}.`);
  }
  return value;
}

function mapStatus(value: string): RoutineStatus {
  switch (value) {
    case 'DRAFT':
    case 'PENDING_REVIEW':
    case 'APPROVED':
    case 'REJECTED':
    case 'REPLACED':
      return value;
    default:
      throw new Error(`La respuesta de rutinas contiene un estado inválido: ${value}.`);
  }
}

function mapIntensityLevel(value: string): RoutineIntensityLevel {
  switch (value) {
    case 'LOW':
    case 'MEDIUM':
    case 'HIGH':
      return value;
    default:
      throw new Error(`La respuesta de rutinas contiene una intensidad inválida: ${value}.`);
  }
}

function mapSummary(raw: RawRoutineSummary): RoutineSummary {
  return {
    routineId: requireIdentifier(raw.id_routine, 'id_routine'),
    trainingProgramId: requireIdentifier(raw.id_workout_program, 'id_workout_program'),
    trainerCreatorId: requireIdentifier(raw.id_trainer_creator, 'id_trainer_creator'),
    creationDate: raw.creation_date,
    status: mapStatus(raw.status),
  };
}

function mapParameters(raw: RawRoutineParameters): RoutineGenerationParameters {
  return {
    totalExercises: raw.total_exercises,
    intensityLevel: mapIntensityLevel(raw.intensity_level),
    cardioRatio: raw.cardio_ratio,
    strengthRatio: raw.strength_ratio,
    flexibilityRatio: raw.flexibility_ratio,
    coveredMuscleGroupIds: raw.covered_muscle_group_ids.map((id) =>
      requireIdentifier(id, 'covered_muscle_group_ids'),
    ),
  };
}

function mapBlock(raw: RawRoutineBlock): RoutineBlock {
  const base: RoutineBlockBase = {
    order: requireNumber(raw.order, 'order'),
    children: raw.children.map(mapBlock),
    ...(raw.notes == null ? {} : { notes: raw.notes }),
  };
  const optionalFields = {
    ...(raw.id_exercise === undefined
      ? {}
      : { exerciseId: requireIdentifier(raw.id_exercise, 'id_exercise') }),
    ...(raw.sets === undefined ? {} : { sets: raw.sets }),
    ...(raw.repetitions === undefined ? {} : { repetitions: raw.repetitions }),
  };
  const optionalTimingFields = {
    ...(raw.rest_seconds === undefined ? {} : { restSeconds: raw.rest_seconds }),
    ...(raw.duration_seconds === undefined ? {} : { durationSeconds: raw.duration_seconds }),
  };

  switch (raw.block_type) {
    case 'WARM_UP':
    case 'CIRCUIT':
      return { ...base, ...optionalFields, ...optionalTimingFields, blockType: raw.block_type };
    case 'SET':
      return {
        ...base,
        ...optionalFields,
        ...optionalTimingFields,
        blockType: 'SET',
        exerciseId: requireIdentifier(raw.id_exercise, 'id_exercise'),
        sets: requireNumber(raw.sets, 'sets'),
        repetitions: requireNumber(raw.repetitions, 'repetitions'),
      };
    case 'EXERCISE':
      return {
        ...base,
        ...optionalFields,
        ...optionalTimingFields,
        blockType: 'EXERCISE',
        exerciseId: requireIdentifier(raw.id_exercise, 'id_exercise'),
      };
    case 'REST':
      if (raw.duration_seconds === undefined && raw.rest_seconds === undefined) {
        throw new Error('La respuesta de rutinas contiene un bloque REST sin duración.');
      }
      if (raw.duration_seconds === undefined) {
        return {
          ...base,
          ...optionalFields,
          blockType: 'REST',
          restSeconds: requireNumber(raw.rest_seconds, 'rest_seconds'),
        };
      }
      return {
        ...base,
        ...optionalFields,
        blockType: 'REST',
        durationSeconds: raw.duration_seconds,
        ...(raw.rest_seconds === undefined ? {} : { restSeconds: raw.rest_seconds }),
      };
    default:
      throw new Error('La respuesta de rutinas contiene un tipo de bloque no reconocido.');
  }
}

function mapDetail(raw: RawRoutineDetail): RoutineDetail {
  return {
    ...mapSummary(raw),
    parameters: mapParameters(raw.parameters),
    composition: raw.composition.map((entry) => ({
      exerciseId: requireIdentifier(entry.id_exercise, 'id_exercise'),
      executionOrder: entry.execution_order,
      sets: entry.sets,
      repetitions: entry.repetitions,
      restSeconds: entry.rest_seconds,
    })),
    structure: { blocks: raw.structure.blocks.map(mapBlock) } satisfies RoutineStructure,
  };
}

/** Real HTTP implementation for the routine data contract. */
export const routineApi: RoutineApi = {
  /** Lists program options provided by the trainer-scoped authorization endpoint. */
  async listAuthorizedPrograms(): Promise<AuthorizedRoutineProgram[]> {
    const records = await httpClient.get<RawAuthorizedProgram[]>(
      `${TRAINING_PROGRAMS_ENDPOINT}/authorized`,
    );
    return records.map((record) => ({
      id: requireIdentifier(record.id_workout_program, 'id_workout_program'),
      name: record.name,
    }));
  },

  /** Lists routines available through the selected training program. */
  async listByProgram(programId: EntityId): Promise<RoutineSummary[]> {
    const records = await httpClient.get<RawRoutineSummary[]>(
      `${TRAINING_PROGRAMS_ENDPOINT}/${encodeURIComponent(String(programId))}/routines`,
    );
    return records.map(mapSummary);
  },

  /** Retrieves and normalizes a routine with its parameters and structure. */
  async getById(routineId: EntityId): Promise<RoutineDetail> {
    const record = await httpClient.get<RawRoutineDetail>(
      `${ROUTINES_ENDPOINT}/${encodeURIComponent(String(routineId))}`,
    );
    return mapDetail(record);
  },
};
