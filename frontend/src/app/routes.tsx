/**
 * Registro único de rutas y entradas de navegación de la aplicación.
 *
 * @remarks
 * Este es el único archivo que declara qué rutas existen, a qué componente se
 * resuelven y qué rol o capacidad se requiere para cada una. Se sigue la regla
 * de navegación de E3-04: "la navegación se declara en un único archivo,
 * indicando qué rol o capacidad ve cada entrada".
 *
 * Each menu route also declares its menu group and icon (app shell, as in
 * `frontend_models/app-shell`), and `BOTTOM_NAV_PATHS` lists the tabs of the
 * phone bottom bar per role. The order of `routes` is the order of the items
 * inside each menu group.
 */
import type { ComponentType } from 'react';
import {
  ChartColumn,
  ClipboardCheck,
  ClipboardList,
  Dumbbell,
  House,
  Layers,
  MapPin,
  NotebookPen,
  PersonStanding,
  ShieldCheck,
  SlidersHorizontal,
  UserCheck,
  Users,
  WandSparkles,
  type LucideIcon,
} from 'lucide-react';
import { DashboardView } from './home/DashboardView';
import { NotFoundView } from './NotFoundView';
import { LoginPage } from '../features/auth/LoginPage';
import { UsersPage } from '../features/users/UsersPage';
import { MuscleGroupsPage } from '../features/muscle-groups/MuscleGroupsPage';
import { SitesPage } from '../features/sites/SitesPage';
import { TrainingProgramsPage } from '../features/training-programs/TrainingProgramsPage';
import { messages } from '../shared/i18n/messages';
import type { UserRole } from '../shared/types/roles';
import type { UserCapabilities } from '../shared/types/roles';
import { ExercisesPage } from '../features/exercises/ExercisesPage';
import { ReportsIndexPage } from '../features/reports/catalog/ReportsIndexPage';
import { ReportContainer } from '../features/reports/detail/ReportContainer';
import { RoutineListContainer } from '../features/routines/list/RoutineListContainer';
import { RoutineDetailContainer } from '../features/routines/detail/RoutineDetailContainer';
import { RoutineCreatorPage } from '../features/routines/creator/RoutineCreatorPage';
import { RoutineReviewPage } from '../features/routines-review/RoutineReviewPage';
import { RoutineGenerationPage } from '../features/routine-generation/RoutineGenerationPage';
import { ClientAdjustmentsPage } from '../features/adjustments/client/ClientAdjustmentsPage';
import { AssignedAdjustmentsPage } from '../features/adjustments/trainer/AssignedAdjustmentsPage';
import { AuthorizationsPage } from '../features/program-access/authorizations/AuthorizationsPage';
import { EnrollmentsPage } from '../features/program-access/enrollments/EnrollmentsPage';
import { ClientAssignedRoutinePage } from '../features/routines/client/ClientAssignedRoutinePage';
import { RoutineAssignmentPage } from '../features/routine-assignment/RoutineAssignmentPage';
import { SettingsPage } from '../features/settings/SettingsPage';

/** Section of the navigation menu, shown as a small uppercase heading. */
export type MenuGroup = 'general' | 'management' | 'training' | 'analysis';

/** Order of the menu groups in the sidebar and the phone drawer. */
export const MENU_GROUPS: readonly MenuGroup[] = ['general', 'management', 'training', 'analysis'];

/**
 * Entrada de una ruta registrada.
 */
export interface RouteDefinition {
  /** Ruta de la URL (por ejemplo, `/exercises`). */
  path: string;
  /** Componente que se renderiza en la ruta. */
  element: ComponentType;
  /** Etiqueta mostrada en el menú de navegación. */
  label: string;
  /** Shorter label for the phone bottom bar, when `label` is too long for a tab. */
  shortLabel?: string;
  /**
   * Menu group of the route; detail routes use it for the breadcrumb. Without
   * it (Configuración), the breadcrumb shows only the label.
   */
  group?: MenuGroup;
  /** Icon shown beside the label in the menu. */
  icon?: LucideIcon;
  /** Roles que pueden ver/acceder a la ruta. Si se omite, cualquier usuario autenticado. */
  roles?: UserRole[] | undefined;
  /** Capacidades que se requieren (se satisface con cualquiera). */
  capabilities?: (keyof UserCapabilities)[] | undefined;
  /** Ruta pública (no requiere sesión). */
  public?: boolean;
  /** Keeps the route out of the navigation menu (e.g. detail pages). */
  hideInMenu?: boolean;
}

/** Entrada del menú de navegación (sin componente, solo para mostrar). */
export interface MenuEntry {
  path: string;
  label: string;
  /** Label used by the phone bottom bar (`shortLabel`, or `label` when it is short). */
  shortLabel: string;
  group: MenuGroup;
  icon: LucideIcon;
  roles?: UserRole[] | undefined;
  capabilities?: (keyof UserCapabilities)[] | undefined;
}

/** Path of the Configuración page, linked from the top bar gear and the phone drawer. */
export const SETTINGS_PATH = '/settings';

/**
 * Rutas registradas. `*` es la ruta de no encontrado (404).
 */
export const routes: RouteDefinition[] = [
  {
    path: '/login',
    element: LoginPage,
    label: messages.nav.logout,
    public: true,
  },
  {
    path: '/',
    element: DashboardView,
    label: messages.nav.home,
    group: 'general',
    icon: House,
  },
  {
    path: '/users',
    element: UsersPage,
    label: messages.nav.users,
    group: 'management',
    icon: Users,
    roles: ['administrator'],
  },
  {
    path: '/sites',
    element: SitesPage,
    label: messages.nav.sites,
    group: 'management',
    icon: MapPin,
    roles: ['administrator'],
  },
  {
    path: '/programs',
    element: TrainingProgramsPage,
    label: messages.nav.programs,
    group: 'management',
    icon: Layers,
    roles: ['administrator'],
  },
  {
    path: '/muscle-groups',
    element: MuscleGroupsPage,
    label: messages.nav.muscleGroups,
    group: 'management',
    icon: PersonStanding,
    roles: ['administrator'],
  },
  {
    // Trainer authorizations per program (RF-16). Administrator-only pending
    // confirmation with the instructors (see docs/frontend/program-access.md),
    // so it sits with the other admin-managed records under Gestión.
    path: '/authorizations',
    element: AuthorizationsPage,
    label: messages.nav.authorizations,
    group: 'management',
    icon: ShieldCheck,
    roles: ['administrator'],
  },
  {
    // Client enrollments per program (RF-17). Mainly a trainer task, limited to
    // their authorized programs; administrators keep access (#204). No
    // capability filter: administrators have none.
    path: '/enrollments',
    element: EnrollmentsPage,
    label: messages.nav.enrollments,
    group: 'training',
    icon: UserCheck,
    roles: ['administrator', 'trainer'],
  },
  {
    // Routine assignments per client (RF-28), same access as enrollments (#204).
    path: '/routine-assignments',
    element: RoutineAssignmentPage,
    label: messages.nav.routineAssignment,
    shortLabel: messages.nav.short.routineAssignment,
    group: 'training',
    icon: ClipboardList,
    roles: ['administrator', 'trainer'],
  },
  {
    path: '/routines',
    element: RoutineListContainer,
    label: messages.nav.routines,
    group: 'training',
    icon: ClipboardList,
    roles: ['trainer'],
    capabilities: ['can_generate', 'can_validate'],
  },
  {
    path: '/routines/:id',
    element: RoutineDetailContainer,
    label: messages.nav.routines,
    group: 'training',
    hideInMenu: true,
    roles: ['trainer'],
    // Reviewers open it from Revisión de rutinas to see what they audit.
    capabilities: ['can_generate', 'can_validate'],
  },
  {
    path: '/routines/review',
    element: RoutineReviewPage,
    label: messages.routineReview.title,
    group: 'training',
    icon: ClipboardCheck,
    roles: ['trainer'],
    capabilities: ['can_validate'],
  },
  {
    // Creator's own routines; trainers can view and resubmit their rejected routines.
    path: '/routines/creator',
    element: RoutineCreatorPage,
    label: messages.nav.myRoutines,
    group: 'training',
    icon: NotebookPen,
    roles: ['trainer'],
    capabilities: ['can_generate'],
  },
  {
    // Trainers generate routines for their programs (RF-20, RF-21). A top-level
    // path keeps "Rutinas" from being highlighted at the same time.
    path: '/generate-routine',
    element: RoutineGenerationPage,
    label: messages.nav.generateRoutine,
    group: 'training',
    icon: WandSparkles,
    roles: ['trainer'],
    capabilities: ['can_generate'],
  },
  {
    // Clients can only consult the active routine resolved from their session.
    path: '/my-routine',
    element: ClientAssignedRoutinePage,
    label: messages.nav.myRoutine,
    group: 'training',
    icon: ClipboardList,
    roles: ['client'],
  },
  {
    // Clients request adjustments of their assigned routines (RF-32, RF-33).
    path: '/adjustments',
    element: ClientAdjustmentsPage,
    label: messages.nav.adjustments,
    shortLabel: messages.nav.short.adjustments,
    group: 'training',
    icon: SlidersHorizontal,
    roles: ['client'],
  },
  {
    // Trainers resolve the requests addressed to them (RF-34). A separate
    // top-level path keeps it from being highlighted as part of `/adjustments`.
    path: '/assigned-adjustments',
    element: AssignedAdjustmentsPage,
    label: messages.nav.assignedAdjustments,
    shortLabel: messages.nav.short.adjustments,
    group: 'training',
    icon: SlidersHorizontal,
    roles: ['trainer'],
  },
  {
    // Last item of "Entrenamiento" for administrators, as in the app shell prototype.
    path: '/exercises',
    element: ExercisesPage,
    label: messages.nav.exercises,
    group: 'training',
    icon: Dumbbell,
    roles: ['trainer', 'administrator'],
  },
  {
    path: '/reports',
    element: ReportsIndexPage,
    label: messages.nav.reports,
    group: 'analysis',
    icon: ChartColumn,
  },
  {
    // Report detail; each report checks its own roles from the registry.
    path: '/reports/:id',
    element: ReportContainer,
    label: messages.nav.reports,
    group: 'analysis',
    hideInMenu: true,
  },
  {
    // Account, security, accessibility and app info, for every signed-in user.
    // No menu group: it is reached from the top bar gear and the phone drawer.
    path: SETTINGS_PATH,
    element: SettingsPage,
    label: messages.nav.settings,
    hideInMenu: true,
  },
  {
    path: '*',
    element: NotFoundView,
    label: messages.notFound.title,
  },
] as const;

/**
 * Indica si una ruta pertenece al menú: tiene grupo e icono y no está oculta.
 *
 * @param route - Ruta registrada.
 */
function isMenuRoute(
  route: RouteDefinition,
): route is RouteDefinition & { group: MenuGroup; icon: LucideIcon } {
  return route.group !== undefined && route.icon !== undefined && route.hideInMenu !== true;
}

/** Entradas mostradas en el menú de navegación (sin login, 404 ni rutas ocultas). */
export const menuEntries: MenuEntry[] = routes.filter(isMenuRoute).map((route) => ({
  path: route.path,
  label: route.label,
  shortLabel: route.shortLabel ?? route.label,
  group: route.group,
  icon: route.icon,
  roles: route.roles,
  capabilities: route.capabilities,
}));

/**
 * Candidate tabs of the phone bottom bar per role, in order. The bar shows
 * the first four the session can see, so a trainer without `can_generate` or
 * `can_validate` (no "Rutinas") still gets four tabs.
 */
export const BOTTOM_NAV_PATHS: Record<UserRole, readonly string[]> = {
  administrator: ['/', '/users', '/routine-assignments', '/reports'],
  trainer: [
    '/',
    '/routines',
    '/routine-assignments',
    '/assigned-adjustments',
    '/reports',
    '/exercises',
  ],
  client: ['/', '/my-routine', '/adjustments', '/reports'],
};

/**
 * Indica si una entrada de navegación es visible para el usuario autenticado.
 *
 * @param entry - Entrada del menú a evaluar.
 * @param hasRole - Comprobación de rol de la sesión.
 * @param hasCapability - Comprobación de capacidad de la sesión.
 */
export function isMenuEntryVisible(
  entry: Pick<MenuEntry, 'roles' | 'capabilities'>,
  hasRole: (role: UserRole) => boolean,
  hasCapability: (capability: keyof UserCapabilities) => boolean,
): boolean {
  const hasAnyRole = !entry.roles || entry.roles.some((role) => hasRole(role));
  const hasAnyCapability =
    !entry.capabilities || entry.capabilities.some((capability) => hasCapability(capability));
  return hasAnyRole && hasAnyCapability;
}
