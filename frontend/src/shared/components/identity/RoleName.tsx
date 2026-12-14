import type { UserRole } from '../../types/roles';
import styles from './RoleName.module.css';

/** Props of the role name. */
export interface RoleNameProps {
  /** Role of the session; picks the color. */
  role: UserRole;
  /** Name to show (see `roleLabel`, e.g. "Jefe de sala"). */
  name: string;
  /** Extra class, e.g. to set the font size. */
  className?: string | undefined;
}

/**
 * The session's role name in its role color, as in Usuarios and the Inicio chip.
 *
 * @remarks
 * Green for clients, blue for trainers and room chiefs, bold violet for
 * administrators. Used by the app shell session card and Configuración, so
 * both always look the same. The text is always written, so color is never
 * the only cue.
 *
 * @param props - Role name properties.
 */
export function RoleName({ role, name, className }: RoleNameProps) {
  const classes = [styles.roleName, styles[role], className].filter(Boolean).join(' ');
  return <span className={classes}>{name}</span>;
}
