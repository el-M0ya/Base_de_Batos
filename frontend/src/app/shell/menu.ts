import { matchRoutes } from 'react-router-dom';
import { messages } from '../../shared/i18n/messages';
import type { AuthenticatedUser } from '../../shared/types/roles';
import type { MenuEntry, MenuGroup } from '../routes';
import { BOTTOM_NAV_PATHS, MENU_GROUPS, isMenuEntryVisible, menuEntries, routes } from '../routes';

/** Maximum number of tabs in the phone bottom bar. */
const BOTTOM_NAV_SIZE = 4;

/** Menu entries of one group, ready to render under its heading. */
export interface MenuSection {
  /** Group key, also used as React key. */
  group: MenuGroup;
  /** Visible heading of the group. */
  title: string;
  /** Entries of the group, in registry order. */
  entries: MenuEntry[];
}

/** Breadcrumb of the current page: menu group › page, or just the page. */
export interface Breadcrumb {
  /** Heading of the page's menu group (e.g. "Gestión"); missing for pages outside the menu. */
  group?: string;
  /** Page label (e.g. "Usuarios"). */
  page: string;
}

/**
 * Menu entries the session may see, filtered by role and capabilities.
 *
 * @param user - Authenticated user.
 */
export function visibleMenuEntries(user: AuthenticatedUser): MenuEntry[] {
  return menuEntries.filter((entry) =>
    isMenuEntryVisible(
      entry,
      (role) => user.role === role,
      (capability) => user.capabilities[capability] === true,
    ),
  );
}

/**
 * Groups entries into the sidebar sections, in `MENU_GROUPS` order, skipping
 * empty groups (a client has no "Gestión").
 *
 * @param entries - Visible menu entries.
 */
export function groupMenuEntries(entries: MenuEntry[]): MenuSection[] {
  return MENU_GROUPS.map((group) => ({
    group,
    title: messages.nav.groups[group],
    entries: entries.filter((entry) => entry.group === group),
  })).filter((section) => section.entries.length > 0);
}

/**
 * Tabs of the phone bottom bar: the first four candidates of the role that
 * the session can see.
 *
 * @param entries - Visible menu entries.
 * @param user - Authenticated user.
 */
export function bottomNavEntries(entries: MenuEntry[], user: AuthenticatedUser): MenuEntry[] {
  return BOTTOM_NAV_PATHS[user.role]
    .map((path) => entries.find((entry) => entry.path === path))
    .filter((entry): entry is MenuEntry => entry !== undefined)
    .slice(0, BOTTOM_NAV_SIZE);
}

/**
 * Path of the menu entry to highlight for the current URL.
 *
 * @remarks
 * The most specific entry wins, so `/routines/review` highlights only
 * "Revisión de rutinas" (not "Rutinas" too) and a detail page such as
 * `/routines/5` or `/reports/REP-04` highlights its list entry. Home is only
 * active on `/` itself.
 *
 * @param pathname - Current URL path.
 * @param entries - Visible menu entries.
 */
export function activeMenuPath(pathname: string, entries: MenuEntry[]): string | undefined {
  const matching = entries.filter(
    (entry) =>
      pathname === entry.path || (entry.path !== '/' && pathname.startsWith(`${entry.path}/`)),
  );
  return matching.sort((a, b) => b.path.length - a.path.length)[0]?.path;
}

/**
 * Breadcrumb of the current page, from the route that matches the URL.
 *
 * @remarks
 * A route without a menu group (Configuración) gets only its page label.
 *
 * @param pathname - Current URL path.
 * @returns `undefined` when no signed-in route matches (the 404 page).
 */
export function breadcrumbFor(pathname: string): Breadcrumb | undefined {
  const candidates = routes.filter((route) => route.public !== true && route.path !== '*');
  // React Router ranks the paths, so `/routines/review` beats `/routines/:id`.
  const matchedPath = matchRoutes(
    candidates.map((route) => ({ path: route.path })),
    pathname,
  )?.at(-1)?.route.path;
  const route = candidates.find((candidate) => candidate.path === matchedPath);
  if (route === undefined) return undefined;
  if (route.group === undefined) return { page: route.label };
  return { group: messages.nav.groups[route.group], page: route.label };
}
