import { messages } from '../../../shared/i18n/messages';
import { scopeAllows, type AuthorizationOperation, type AuthorizationScope } from '../api/types';
import styles from './PermissionChips.module.css';

const t = messages.programAccess.authorizations.permission;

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
  return (
    <ul className={styles.chips}>
      {OPERATIONS.filter((operation) => scopeAllows(scope, operation)).map((operation) => (
        <li key={operation} className={styles.chip}>
          {t[operation]}
        </li>
      ))}
    </ul>
  );
}
