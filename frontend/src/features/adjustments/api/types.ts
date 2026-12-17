/**
 * Domain types and API contract for routine adjustment requests (E8-08).
 *
 * @remarks
 * A client asks for an adjustment of one of their assigned routines and picks
 * the trainer who will handle it (RF-32, RF-33). Only that trainer can record
 * the result (RF-34). A routine cannot have two open requests from the same
 * client at once (R12).
 *
 * Resolving does not pick another routine: the trainer edits the composition
 * of the original routine and the backend creates a new, approved routine
 * for that client from it (origin = original routine, RF-27), closes the old
 * assignment and assigns the new routine, all in one transaction.
 *
 * The API adapter maps the backend's snake_case fields (`id_request`,
 * `request_date`, `adjustment_description`, ...) to this camelCase model.
 */

/**
 * Lifecycle status of a request, mirroring the backend `RequestStatus` enum.
 *
 * @remarks
 * `PENDING` and `IN_PROGRESS` count as open requests for rule R12.
 */
export type AdjustmentStatus = 'PENDING' | 'IN_PROGRESS' | 'RESOLVED' | 'CANCELLED';

/**
 * Who is looking at a request.
 *
 * @remarks
 * A client wants to know which trainer handles it; a trainer, which client
 * made it. The cards and the detail show that counterpart accordingly.
 */
export type AdjustmentPerspective = 'client' | 'trainer';

/** Statuses that keep a request open and block a new one for the same routine (R12). */
export const OPEN_ADJUSTMENT_STATUSES: readonly AdjustmentStatus[] = ['PENDING', 'IN_PROGRESS'];

/**
 * Returns whether a request is still open (pending or in progress).
 *
 * @param status - Status to check.
 */
export function isOpenAdjustmentStatus(status: AdjustmentStatus): boolean {
  return OPEN_ADJUSTMENT_STATUSES.includes(status);
}

/**
 * Collects the routines that already have an open request (R12).
 *
 * @param requests - Requests of one client.
 * @returns Ids of the routines a new request cannot be made for.
 */
export function routinesWithOpenRequest(
  requests: readonly AdjustmentRequest[],
): ReadonlySet<string> {
  return new Set(
    requests
      .filter((request) => isOpenAdjustmentStatus(request.status))
      .map((request) => request.routineId),
  );
}

/**
 * Error codes the adjustment API reports in `ApiError.code`.
 *
 * @remarks
 * The views translate these codes into Spanish texts from `messages.ts`, so
 * the API layer never carries user-facing wording.
 */
export const ADJUSTMENT_ERROR_CODES = {
  /** The routine already has an open request from the same client (R12). */
  pendingRequestExists: 'PENDING_REQUEST_EXISTS',
  /** The routine is not assigned to the client. */
  routineNotAssigned: 'ROUTINE_NOT_ASSIGNED',
  /** The chosen trainer does not exist. */
  trainerNotFound: 'TRAINER_NOT_FOUND',
  /** The acting trainer is not the one the client selected (RF-34). */
  trainerMismatch: 'TRAINER_MISMATCH',
  /** The request is already resolved or cancelled. */
  requestNotOpen: 'REQUEST_NOT_OPEN',
  /** The request does not exist. */
  requestNotFound: 'REQUEST_NOT_FOUND',
  /** The adjusted composition is empty, has invalid values or adds exercises. */
  invalidComposition: 'INVALID_COMPOSITION',
  /** A required text field is empty. */
  invalidInput: 'INVALID_INPUT',
} as const;

/** Outcome recorded by the selected trainer when resolving a request. */
export interface AdjustmentResult {
  /** Description of the manual adjustment that was made. */
  description: string;
  /** Date on which the trainer answered the request. */
  responseDate: string;
  /** Identifier of the trainer who resolved the request. */
  resolverTrainerId: string;
  /** Display name of the trainer who resolved the request. */
  resolverTrainerName: string;
  /** Identifier of the routine the backend created from the adjusted composition. */
  resultingRoutineId: string | null;
  /** Display name of the routine the backend created; `null` when the answer created none. */
  resultingRoutineName: string | null;
}

/**
 * One exercise of a routine's composition (the `contains` relation).
 *
 * @remarks
 * The order is the position in the array, so reordering means moving the
 * entry; the adapter sends it as `execution_order`. The database requires
 * `sets > 0`, `repetitions > 0` and `rest_time_seconds >= 0`.
 */
export interface CompositionEntry {
  /** Exercise identifier. */
  exerciseId: string;
  /** Exercise display name. */
  exerciseName: string;
  /** Number of sets. */
  sets: number;
  /** Repetitions per set. */
  repetitions: number;
  /** Rest between sets, in seconds. */
  restSeconds: number;
}

/** Adjustment request as shown to clients and trainers. */
export interface AdjustmentRequest {
  /** Unique request identifier. */
  id: string;
  /** Identifier of the client who made the request. */
  clientId: string;
  /** Display name of the client who made the request. */
  clientName: string;
  /** Identifier of the assigned routine to adjust. */
  routineId: string;
  /** Display name of the routine to adjust. */
  routineName: string;
  /**
   * Program the routine belongs to; optional, so the cards still work when
   * the backend does not send it (they show the plain program icon).
   */
  programId?: number;
  /** Display name of that program; shown above the routine name when present. */
  programName?: string;
  /** Identifier of the trainer selected by the client. */
  trainerId: string;
  /** Display name of the trainer selected by the client. */
  trainerName: string;
  /** Reason given by the client. */
  reason: string;
  /** Date on which the request was made. */
  requestDate: string;
  /** Current lifecycle status. */
  status: AdjustmentStatus;
  /** Result recorded by the trainer; present only once the request is resolved. */
  result?: AdjustmentResult;
}

/** Selectable item (routine or trainer) shown in the forms. */
export interface AdjustmentOption {
  /** Routines a trainer option can adjust; omitted when the trainer can adjust any of them. */
  routineIds?: string[];
  /** Identifier sent to the API. */
  id: string;
  /** Display name. */
  name: string;
}

/** Choices the client needs to fill in a new request. */
export interface AdjustmentRequestOptions {
  /** Routines currently assigned to the client. */
  routines: AdjustmentOption[];
  /** Trainers the client can choose to handle the request. */
  trainers: AdjustmentOption[];
}

/** Fields sent when a client creates a request. */
export interface AdjustmentRequestInput {
  /** Assigned routine to adjust. */
  routineId: string;
  /** Trainer who will handle the request. */
  trainerId: string;
  /** Reason for the adjustment. */
  reason: string;
}

/** Fields sent when the selected trainer resolves a request. */
export interface AdjustmentResolutionInput {
  /** Description of the manual adjustment. */
  description: string;
  /**
   * Adjusted composition: the original exercises, possibly removed,
   * reordered or with new values. The backend builds the new routine from it.
   */
  composition: CompositionEntry[];
}

/** Contract shared by the real and in-memory adjustment API implementations. */
export interface AdjustmentApi {
  /** Lists the requests made by a client. */
  listForClient(clientId: string): Promise<AdjustmentRequest[]>;
  /** Lists the requests addressed to a trainer. */
  listForTrainer(trainerId: string): Promise<AdjustmentRequest[]>;
  /** Loads the routines and trainers a client can choose from. */
  getRequestOptions(clientId: string): Promise<AdjustmentRequestOptions>;
  /** Loads the composition of the routine a request wants adjusted, in execution order. */
  getOriginalComposition(requestId: string): Promise<CompositionEntry[]>;
  /** Creates a request; rejects with 409 when the routine already has an open one (R12). */
  create(clientId: string, input: AdjustmentRequestInput): Promise<AdjustmentRequest>;
  /**
   * Resolves a request with an adjusted composition; the backend creates the
   * new routine and reassigns it. Rejects with 403 when the trainer is not the
   * selected one.
   */
  resolve(
    requestId: string,
    trainerId: string,
    input: AdjustmentResolutionInput,
  ): Promise<AdjustmentRequest>;
}
