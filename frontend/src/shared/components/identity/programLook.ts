import { Bike, Dumbbell, Flame, Footprints, HeartPulse, Mountain, Target, Zap } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

/** Icon and color that tell one program apart from the others in a list. */
export interface ProgramLook {
  /** Lucide icon drawn in the round icon. */
  icon: LucideIcon;
  /** CSS color of the icon. */
  color: string;
}

const ICONS: readonly LucideIcon[] = [
  Dumbbell,
  HeartPulse,
  Flame,
  Zap,
  Mountain,
  Footprints,
  Bike,
  Target,
];

const COLORS: readonly string[] = [
  'var(--color-primary-hover)',
  'var(--color-link)',
  'var(--color-success)',
  'var(--color-warning)',
  'var(--color-intensity-low)',
  'var(--color-error)',
];

/**
 * Icon and color of a program, always the same for the same program id.
 *
 * @remarks
 * Programs have no category or icon of their own, so the look only helps to
 * tell programs apart at a glance; the program name is always written next to
 * it. Icons and colors cycle separately (8 × 6), so the first 24 programs all
 * look different.
 *
 * @param programId - Program identifier.
 * @returns The program's icon and color.
 */
export function programLook(programId: number): ProgramLook {
  const index = Math.abs(Math.trunc(programId)) - 1;
  const position = index < 0 ? 0 : index;
  return {
    icon: ICONS[position % ICONS.length] ?? Dumbbell,
    color: COLORS[position % COLORS.length] ?? 'var(--color-info)',
  };
}
