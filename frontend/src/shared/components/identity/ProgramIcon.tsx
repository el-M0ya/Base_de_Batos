import { Dumbbell } from 'lucide-react';
import { programLook } from './programLook';
import { RoundIcon } from './RoundIcon';

/** Props of the program icon. */
export interface ProgramIconProps {
  /** `small` fits a table row; `medium` (default) matches `Avatar` on cards. */
  size?: 'small' | 'medium';
  /** Program shown; when given, the icon gets that program's own icon and color. */
  programId?: number | undefined;
}

/**
 * Round icon shown before a workout program's name.
 *
 * @remarks
 * Shared so every screen that lists programs (enrollments, programs, routines,
 * reports) marks them the same way. Without `programId` it is the lavender
 * dumbbell. Lists that mix routines of several programs (Rutinas, Mis rutinas,
 * Revisión de rutinas) pass `programId` so each program is easy to spot: the
 * look comes from `programLook` and has no meaning beyond telling programs
 * apart. Decorative: the program name next to it is what counts.
 *
 * @param props - Icon properties.
 */
export function ProgramIcon({ size = 'medium', programId }: ProgramIconProps) {
  if (programId === undefined) return <RoundIcon icon={Dumbbell} size={size} />;
  const { icon, color } = programLook(programId);
  return <RoundIcon icon={icon} size={size} color={color} />;
}
