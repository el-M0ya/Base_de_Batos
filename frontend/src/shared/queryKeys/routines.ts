/** Identifier types accepted by the routine query keys. */
type EntityId = string | number;

/** Normalizes a client identifier for use in routine queries. */
export function normalizeRoutineClientId(identifier: EntityId | null | undefined): string | null {
  if (typeof identifier === 'string') {
    const normalized = identifier.trim();
    return normalized.length > 0 ? normalized : null;
  }
  if (typeof identifier === 'number' && Number.isSafeInteger(identifier) && identifier > 0) {
    return String(identifier);
  }
  return null;
}

/** Shared cache key for the active routine assigned to one client. */
export function activeClientRoutineQueryKey(clientId: EntityId | null | undefined) {
  return ['routines', 'active-client', normalizeRoutineClientId(clientId)] as const;
}

/** Shared cache key for the programs the signed-in trainer is authorized on. */
export function authorizedRoutineProgramsQueryKey() {
  return ['routines', 'authorized-programs'] as const;
}

/** Cache key for the list of routines pending review; shared so other features can refresh it. */
export const pendingReviewsQueryKey = ['routines', 'pending-reviews'] as const;
