import { httpClient } from '../../../shared/api/httpClient';
import { routineName } from '../../../shared/i18n/routineName';
import type {
  AdjustmentApi,
  AdjustmentOption,
  AdjustmentRequest,
  AdjustmentRequestInput,
  AdjustmentRequestOptions,
  AdjustmentResolutionInput,
  AdjustmentResult,
  AdjustmentStatus,
  CompositionEntry,
} from './types';

/**
 * Base path of the adjustment endpoints.
 *
 * @remarks
 * Proposed contract for E8-07 (backend not merged yet). Field names follow the
 * backend entities `AdjustmentRequest` and `AdjustmentResult`; the `*_name`
 * fields are display names the backend joins in so the cards need no extra
 * requests. Confirm both with the backend team before switching to real mode.
 */
const ADJUSTMENTS_ENDPOINT = '/adjustment-requests';

/** Identifier as the backend sends it (`INTEGER` columns arrive as numbers). */
type RawId = string | number;

/** `adjustment_result` row as returned by the backend. */
interface RawAdjustmentResult {
  adjustment_description: string;
  response_date: string;
  id_trainer_resolver: RawId;
  trainer_resolver_name: string;
  id_routine_resulting: RawId | null;
  /** Optional until backend issue #241 gives routines a name. */
  routine_resulting_name?: string | null;
}

/** `request` row (plus its optional result) as returned by the backend. */
interface RawAdjustmentRequest {
  id_request: RawId;
  id_client: RawId;
  client_name: string;
  id_routine: RawId;
  /** Optional until backend issue #241 gives routines a name. */
  routine_name?: string | null;
  /** Optional: lets the cards show the routine's program (docs/frontend/adjustments.md §4). */
  id_workout_program?: RawId | null;
  program_name?: string | null;
  id_trainer: RawId;
  trainer_name: string;
  reason: string;
  request_date: string;
  status: AdjustmentStatus;
  result?: RawAdjustmentResult | null;
}

/** Selectable routine or trainer as returned by the backend. */
interface RawOption {
  routine_ids?: RawId[];
  id: RawId;
  name: string;
}

/** Form options as returned by the backend. */
interface RawRequestOptions {
  routines: RawOption[];
  trainers: RawOption[];
}

/**
 * Composition entry as returned by the backend.
 *
 * @remarks
 * Same fields as `CompositionEntry` in `routers/assignments.py`, plus the
 * exercise name for display.
 */
interface RawCompositionEntry {
  id_exercise: RawId;
  exercise_name: string;
  execution_order: number;
  sets: number;
  repetitions: number;
  rest_seconds: number;
}

/** Maps a backend composition, sorted by execution order, to the frontend model. */
function mapComposition(raw: readonly RawCompositionEntry[]): CompositionEntry[] {
  return [...raw]
    .sort((a, b) => a.execution_order - b.execution_order)
    .map((item) => ({
      exerciseId: String(item.id_exercise),
      exerciseName: item.exercise_name,
      sets: item.sets,
      repetitions: item.repetitions,
      restSeconds: item.rest_seconds,
    }));
}

/** Maps a backend result to the frontend model. */
function mapResult(raw: RawAdjustmentResult): AdjustmentResult {
  return {
    description: raw.adjustment_description,
    responseDate: raw.response_date,
    resolverTrainerId: String(raw.id_trainer_resolver),
    resolverTrainerName: raw.trainer_resolver_name,
    resultingRoutineId: raw.id_routine_resulting == null ? null : String(raw.id_routine_resulting),
    resultingRoutineName:
      raw.id_routine_resulting == null
        ? 'Sin nueva rutina'
        : routineName(raw.routine_resulting_name, raw.id_routine_resulting),
  };
}

/** Maps the optional program of a request; omits it unless both fields arrive. */
function mapProgram(
  raw: RawAdjustmentRequest,
): Pick<AdjustmentRequest, 'programId' | 'programName'> {
  if (raw.id_workout_program == null || raw.program_name == null) return {};
  return { programId: Number(raw.id_workout_program), programName: raw.program_name };
}

/** Maps a backend request to the frontend model. */
function mapRequest(raw: RawAdjustmentRequest): AdjustmentRequest {
  return {
    id: String(raw.id_request),
    clientId: String(raw.id_client),
    clientName: raw.client_name,
    routineId: String(raw.id_routine),
    routineName: routineName(raw.routine_name, raw.id_routine),
    ...mapProgram(raw),
    trainerId: String(raw.id_trainer),
    trainerName: raw.trainer_name,
    reason: raw.reason,
    requestDate: raw.request_date,
    status: raw.status,
    // `exactOptionalPropertyTypes`: omit the key instead of setting it to undefined.
    ...(raw.result ? { result: mapResult(raw.result) } : {}),
  };
}

/** Maps a backend option to the frontend model. */
function mapOption(raw: RawOption): AdjustmentOption {
  return {
    id: String(raw.id),
    name: raw.name,
    ...(raw.routine_ids ? { routineIds: raw.routine_ids.map(String) } : {}),
  };
}

/** Builds `/adjustment-requests/<segment>/<id>` with the id safely encoded. */
function pathFor(segment: string, id: string): string {
  return `${ADJUSTMENTS_ENDPOINT}/${segment}/${encodeURIComponent(id)}`;
}

/**
 * Real HTTP implementation of the adjustment API.
 *
 * @remarks
 * The backend authorizes every call with the session token; the ids sent here
 * only say which client or trainer the call is about.
 */
export const adjustmentApi: AdjustmentApi = {
  /** Lists the requests made by a client. */
  async listForClient(clientId: string): Promise<AdjustmentRequest[]> {
    const records = await httpClient.get<RawAdjustmentRequest[]>(pathFor('client', clientId));
    return records.map(mapRequest);
  },

  /** Lists the requests addressed to a trainer. */
  async listForTrainer(trainerId: string): Promise<AdjustmentRequest[]> {
    const records = await httpClient.get<RawAdjustmentRequest[]>(pathFor('trainer', trainerId));
    return records.map(mapRequest);
  },

  /** Loads the client's assigned routines and the selectable trainers. */
  async getRequestOptions(clientId: string): Promise<AdjustmentRequestOptions> {
    const options = await httpClient.get<RawRequestOptions>(
      `${pathFor('client', clientId)}/options`,
    );
    return {
      routines: options.routines.map(mapOption),
      trainers: options.trainers.map(mapOption),
    };
  },

  /** Loads the composition of the routine the request wants adjusted. */
  async getOriginalComposition(requestId: string): Promise<CompositionEntry[]> {
    const composition = await httpClient.get<RawCompositionEntry[]>(
      `${ADJUSTMENTS_ENDPOINT}/${encodeURIComponent(requestId)}/original-composition`,
    );
    return mapComposition(composition);
  },

  /** Creates a request for one of the client's assigned routines. */
  async create(clientId: string, input: AdjustmentRequestInput): Promise<AdjustmentRequest> {
    const record = await httpClient.post<RawAdjustmentRequest>(ADJUSTMENTS_ENDPOINT, {
      id_client: clientId,
      id_routine: input.routineId,
      id_trainer: input.trainerId,
      reason: input.reason,
    });
    return mapRequest(record);
  },

  /**
   * Resolves a request with the adjusted composition.
   *
   * @remarks
   * In one transaction the backend creates the new routine (approved, for
   * this client, with the original as its origin), closes the old assignment,
   * assigns the new routine and stores the `adjustment_result`. The response
   * is the resolved request, whose result names the new routine.
   */
  async resolve(
    requestId: string,
    trainerId: string,
    input: AdjustmentResolutionInput,
  ): Promise<AdjustmentRequest> {
    const record = await httpClient.post<RawAdjustmentRequest>(
      `${ADJUSTMENTS_ENDPOINT}/${encodeURIComponent(requestId)}/result`,
      {
        id_trainer_resolver: trainerId,
        adjustment_description: input.description,
        composition: input.composition.map((item, index) => ({
          id_exercise: item.exerciseId,
          execution_order: index + 1,
          sets: item.sets,
          repetitions: item.repetitions,
          rest_seconds: item.restSeconds,
        })),
      },
    );
    return mapRequest(record);
  },
};
