/**
 * Application router (E3-05).
 *
 * @remarks
 * Uses `BrowserRouter` in normal operation and `HashRouter` when the mock mode
 * is active (`VITE_API_MODE=mock`), so the static demo on GitHub Pages survives
 * a page reload. Routes are declared from the single registry in `routes.tsx`
 * and every non-public route is protected by `RouteGuard`. The session comes
 * from `AuthProvider` in `App.tsx`.
 */
import { BrowserRouter, HashRouter, Navigate, Routes, Route } from 'react-router-dom';
import { useAuth } from '../shared/auth/useAuth';
import { AppLayout } from './AppLayout';
import { LoginPage } from '../features/auth/LoginPage';
import { LandingPage } from '../features/landing/LandingPage';
import { routes } from './routes';
import { RouteGuard } from './RouteGuard';
import { messages } from '../shared/i18n/messages';

/** In mock mode the hash router is used for the static demo. */
const useHashRouter = import.meta.env.VITE_API_MODE === 'mock';

/**
 * Root routing component.
 *
 * @remarks
 * While the session is being restored (`isLoading`) it shows a loading text.
 * Once ready, it renders one of two route sets, so the application shell
 * (menu and "Cerrar sesión") only exists for an authenticated user:
 * - without a session (`GuestRoutes`), only the public home page (`/`) and
 *   `/login` are available;
 * - with a session (`AuthenticatedRoutes`), every route renders inside
 *   `AppLayout` and is guarded by role or capability.
 *
 * Logging in or out flips `isAuthenticated`, so the router swaps the route set
 * by itself and the `Navigate` redirects take the user to the right page.
 */
export function AppRouter() {
  const RouterComponent = useHashRouter ? HashRouter : BrowserRouter;
  const { isLoading, isAuthenticated } = useAuth();

  if (isLoading) {
    return <div data-testid="router-loading">{messages.states.loading}</div>;
  }

  return (
    <RouterComponent>{isAuthenticated ? <AuthenticatedRoutes /> : <GuestRoutes />}</RouterComponent>
  );
}

/**
 * Routes for a visitor without a session: the public home page, the login page,
 * and a redirect to the login from any other path.
 */
function GuestRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

/**
 * Routes for an authenticated user: the registry rendered inside `AppLayout`.
 * `/login` sends the user home, which is also what happens right after a
 * successful login.
 */
function AuthenticatedRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Navigate to="/" replace />} />
      <Route path="/" element={<AppLayout />}>
        {routes
          .filter((route) => route.path !== '/login')
          .map((route) => {
            const Element = route.element;
            const element = route.public ? (
              <Element />
            ) : (
              <RouteGuard
                roles={route.roles}
                capabilities={route.capabilities}
                element={<Element />}
              />
            );
            // `/` is the index child of the layout; the rest are relative paths ("exercises").
            return route.path === '/' ? (
              <Route key={route.path} index element={element} />
            ) : (
              <Route
                key={route.path}
                path={route.path === '*' ? '*' : route.path.slice(1)}
                element={element}
              />
            );
          })}
      </Route>
    </Routes>
  );
}
