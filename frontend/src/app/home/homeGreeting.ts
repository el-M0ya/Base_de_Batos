import type { LucideIcon } from 'lucide-react';
import { ClipboardCheck, ClipboardList, Users, WandSparkles } from 'lucide-react';
import { intlLocale } from '../../shared/i18n/locale';
import { messages } from '../../shared/i18n/messages';
import type { AuthenticatedUser } from '../../shared/types/roles';

const t = messages.dashboard;

/**
 * "Buenos días" (5:00–11:59), "Buenas tardes" (12:00–19:59) or
 * "Buenas noches" (the rest), from the local hour of `now`.
 *
 * @param now - Current date and time.
 */
export function greetingFor(now: Date): string {
  const hour = now.getHours();
  if (hour >= 5 && hour < 12) return t.greeting.morning;
  if (hour >= 12 && hour < 20) return t.greeting.afternoon;
  return t.greeting.evening;
}

/**
 * Today's date as the hero's eyebrow, e.g. "Martes, 15 de diciembre" or
 * "Tuesday, December 15".
 *
 * @param now - Current date and time.
 */
export function formatToday(now: Date): string {
  const text = new Intl.DateTimeFormat(intlLocale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(now);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Main button of the hero. */
export interface HeroAction {
  to: string;
  label: string;
  icon: LucideIcon;
}

/**
 * The one thing each role does most from the home page, or `null` for a
 * trainer without capabilities (nothing to start yet).
 *
 * @param user - Authenticated user.
 */
export function heroActionFor(user: AuthenticatedUser): HeroAction | null {
  switch (user.role) {
    case 'administrator':
      return { to: '/users', label: t.action.users, icon: Users };
    case 'client':
      return { to: '/my-routine', label: t.action.myRoutine, icon: ClipboardList };
    case 'trainer':
      if (user.capabilities.can_generate) {
        return { to: '/generate-routine', label: t.action.generate, icon: WandSparkles };
      }
      if (user.capabilities.can_validate) {
        return { to: '/routines/review', label: t.action.review, icon: ClipboardCheck };
      }
      return null;
  }
}
