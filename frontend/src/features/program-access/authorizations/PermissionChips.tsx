import { BadgeList } from '../../../shared/components/badges/BadgeList';
import { messages } from '../../../shared/i18n/messages';
import { scopeAllows, type AuthorizationOperation, type AuthorizationScope } from '../api/types';

const t = messages.programAccess.authorizations;

/** Operations in display order. */
const OPERATIONS: readonly AuthorizationOperation[] = ['generate', 'validate'];

/** Props of the permission chips. */
export interface PermissionChipsProps {
  /** Scope of the authorization. */
  scope: AuthorizationScope;
}

/**
 * Chips naming the operations an authorization allows ("Generar", "Validar").
 *
 * @remarks
 * Only allowed operations get a chip, so a row reads as a short list instead
 * of a grid of yes/no values. Every authorization allows at least one.
 *
 * @param props - Chip properties.
 */
export function PermissionChips({ scope }: PermissionChipsProps) {
  const items = OPERATIONS.filter((operation) => scopeAllows(scope, operation)).map(
    (operation) => ({ id: operation, name: t.permission[operation] }),
  );
  return <BadgeList label={t.columns.permissions} items={items} />;
}
