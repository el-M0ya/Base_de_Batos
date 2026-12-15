import type { LucideIcon } from 'lucide-react';
import { ClipboardList, UserCheck } from 'lucide-react';
import { messages } from '../../shared/i18n/messages';
import type { AuthenticatedUser } from '../../shared/types/roles';

const t = messages.dashboard.shortcuts;

/** One quick link under the home hero. */
export interface HomeShortcut {
  to: string;
  title: string;
  description: string;
  icon: LucideIcon;
}

/**
 * Quick links of the home page: actions the user starts (nothing is waiting
 * in them, so they are not cards).
 *
 * @remarks
 * Only trainers get them: assigning routines and enrolling clients in their
 * programs (#247). Administrators reach both screens from the menu, and
 * their home stays on accounts and coverage. Icons match the menu entries.
 *
 * @param user - Authenticated user.
 */
export function homeShortcutsFor(user: AuthenticatedUser): HomeShortcut[] {
  if (user.role !== 'trainer') return [];
  return [
    {
      to: '/routine-assignments',
      title: t.assign.title,
      description: t.assign.description,
      icon: ClipboardList,
    },
    {
      to: '/enrollments',
      title: t.enroll.title,
      description: t.enroll.description,
      icon: UserCheck,
    },
  ];
}
