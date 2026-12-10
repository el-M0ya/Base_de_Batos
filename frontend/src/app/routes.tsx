/**
 * Registro único de rutas y entradas de navegación de la aplicación.
 *
 * @remarks
 * Este es el único archivo que declara qué rutas existen, a qué componente se
 * resuelven y qué rol o capacidad se requiere para cada una. Se sigue la regla
 * de navegación de E3-04: "la navegación se declara en un único archivo,
 * indicando qué rol o capacidad ve cada entrada".
 *
 * Las rutas de funcionalidades que aún no se implementan apuntan a
 * `ComingSoonView` y se conectarán a sus componentes reales en las épocas
 * correspondientes.
 */
import type { ComponentType } from 'react';
import { DashboardView } from './DashboardView';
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
  roles?: UserRole[] | undefined;
  capabilities?: (keyof UserCapabilities)[] | undefined;
}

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
  },
  {
    path: '/exercises',
    element: ExercisesPage,
    label: messages.nav.exercises,
    roles: ['trainer', 'administrator'],
  },
  {
    path: '/routines',
    element: RoutineListContainer,
    label: messages.nav.routines,
    roles: ['trainer'],
    capabilities: ['can_generate', 'can_validate'],
  },
  {
    path: '/routines/:id',
    element: RoutineDetailContainer,
    label: messages.nav.routines,
    hideInMenu: true,
    roles: ['trainer'],
    capabilities: ['can_generate'],
  },
  {
    path: '/routines/review',
    element: RoutineReviewPage,
    label: messages.routineReview.title,
    roles: ['trainer'],
    capabilities: ['can_validate'],
  },
  {
    // Creator's own routines; trainers can view and resubmit their rejected routines.
    path: '/routines/creator',
    element: RoutineCreatorPage,
    label: messages.nav.myRoutines,
    roles: ['trainer'],
    capabilities: ['can_generate'],
  },
  {
    // Trainers generate routines for their programs (RF-20, RF-21). A top-level
    // path keeps "Rutinas" from being highlighted at the same time.
    path: '/generate-routine',
    element: RoutineGenerationPage,
    label: messages.nav.generateRoutine,
    roles: ['trainer'],
    capabilities: ['can_generate'],
  },
  {
    // Clients can only consult the active routine resolved from their session.
    path: '/my-routine',
    element: ClientAssignedRoutinePage,
    label: messages.nav.myRoutine,
    roles: ['client'],
  },
  {
    // Clients request adjustments of their assigned routines (RF-32, RF-33).
    path: '/adjustments',
    element: ClientAdjustmentsPage,
    label: messages.nav.adjustments,
    roles: ['client'],
  },
  {
    // Trainers resolve the requests addressed to them (RF-34). A separate
    // top-level path keeps it from being highlighted as part of `/adjustments`.
    path: '/assigned-adjustments',
    element: AssignedAdjustmentsPage,
    label: messages.nav.assignedAdjustments,
    roles: ['trainer'],
  },
  {
    path: '/reports',
    element: ReportsIndexPage,
    label: messages.nav.reports,
  },
  {
    // Report detail; each report checks its own roles from the registry.
    path: '/reports/:id',
    element: ReportContainer,
    label: messages.nav.reports,
    hideInMenu: true,
  },
  {
    path: '/users',
    element: UsersPage,
    label: messages.nav.users,
    roles: ['administrator'],
  },
  {
    path: '/sites',
    element: SitesPage,
    label: messages.nav.sites,
    roles: ['administrator'],
  },
  {
    path: '/programs',
    element: TrainingProgramsPage,
    label: messages.nav.programs,
    roles: ['administrator'],
  },
  {
    path: '/muscle-groups',
    element: MuscleGroupsPage,
    label: messages.nav.muscleGroups,
    roles: ['administrator'],
  },
  {
    // Trainer authorizations per program (RF-16). Administrator-only pending
    // confirmation with the instructors (see docs/frontend/program-access.md).
    path: '/authorizations',
    element: AuthorizationsPage,
    label: messages.nav.authorizations,
    roles: ['administrator'],
  },
  {
    // Client enrollments per program (RF-17). Same pending confirmation as above.
    path: '/enrollments',
    element: EnrollmentsPage,
    label: messages.nav.enrollments,
    roles: ['administrator'],
  },
  {
    // Routine assignments per client (RF-28); `POST /assignments` requires an administrator.
    path: '/routine-assignments',
    element: RoutineAssignmentPage,
    label: messages.nav.routineAssignment,
    roles: ['administrator'],
  },
  {
    path: '*',
    element: NotFoundView,
    label: messages.notFound.title,
  },
] as const;

/** Entradas mostradas en el menú de navegación (sin login, 404 ni rutas ocultas). */
export const menuEntries: MenuEntry[] = routes
  .filter((route) => route.path !== '/login' && route.path !== '*' && route.hideInMenu !== true)
  .map((route) => ({
    path: route.path,
    label: route.label,
    roles: route.roles,
    capabilities: route.capabilities,
  }));

/**
 * Indica si una entrada de navegación es visible para el usuario autenticado.
 *
 * @param entry - Entrada del menú a evaluar.
 * @param hasRole - Comprobación de rol de la sesión.
 * @param hasCapability - Comprobación de capacidad de la sesión.
 */
export function isMenuEntryVisible(
  entry: MenuEntry,
  hasRole: (role: UserRole) => boolean,
  hasCapability: (capability: keyof UserCapabilities) => boolean,
): boolean {
  const hasAnyRole = !entry.roles || entry.roles.some((role) => hasRole(role));
  const hasAnyCapability =
    !entry.capabilities || entry.capabilities.some((capability) => hasCapability(capability));
  return hasAnyRole && hasAnyCapability;
}
