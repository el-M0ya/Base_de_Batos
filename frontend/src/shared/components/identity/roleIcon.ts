import { Dumbbell, ShieldUser, User, type LucideIcon } from 'lucide-react';
import type { UserRole } from '../../types/roles';

/**
 * Icon of each role: shield for administrators, dumbbell for trainers,
 * person for clients.
 *
 * @remarks
 * Shared by the dashboard role chip and the Usuarios table, so a role looks
 * the same everywhere. Each role also has a color token (`--color-role-*`).
 */
export const ROLE_ICON: Record<UserRole, LucideIcon> = {
  administrator: ShieldUser,
  trainer: Dumbbell,
  client: User,
};
