import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../shared/auth/useAuth';
import { PHONE_MEDIA_QUERY, useMediaQuery } from '../shared/hooks/useMediaQuery';
import { roleLabel } from '../shared/i18n/roleLabel';
import { SETTINGS_PATH } from './routes';
import { BottomNav } from './shell/BottomNav';
import {
  activeMenuPath,
  bottomNavEntries,
  breadcrumbFor,
  groupMenuEntries,
  visibleMenuEntries,
} from './shell/menu';
import { MobileTopBar } from './shell/MobileTopBar';
import { NavDrawer } from './shell/NavDrawer';
import { Sidebar } from './shell/Sidebar';
import { TopBar } from './shell/TopBar';
import styles from './AppLayout.module.css';

/**
 * Diseño de la aplicación: barra lateral de navegación, barra superior y área
 * de contenido donde se renderiza la ruta activa mediante `<Outlet />`.
 *
 * @remarks
 * Se usa como elemento de la ruta padre `/` del enrutador, por lo que todas las
 * rutas protegidas heredan este diseño. La ruta `/login` se declara fuera de
 * este layout, por lo que no muestra la barra lateral.
 *
 * Container of the app shell (`frontend_models/app-shell`): the only shell
 * component with hooks. It reads the session, the URL and the screen size,
 * builds the menu with the pure helpers of `shell/menu.ts` and renders one
 * layout only, as the prototypes differ:
 * - desktop: `Sidebar` + `TopBar` (breadcrumb and settings gear);
 * - phone (`PHONE_MEDIA_QUERY`): `MobileTopBar` (☰) + `NavDrawer` with the
 *   full menu and the "Configuración" link + `BottomNav` with four tabs.
 *
 * The router only renders it with a session, so `user` is never `null` here.
 */
export function AppLayout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const isPhone = useMediaQuery(PHONE_MEDIA_QUERY);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  if (user === null) return null;

  const entries = visibleMenuEntries(user);
  const sections = groupMenuEntries(entries);
  const activePath = activeMenuPath(pathname, entries);
  const isSettingsActive = pathname === SETTINGS_PATH;
  const session = {
    email: user.email,
    role: user.role,
    roleName: roleLabel(user),
    onLogout: () => void logout(),
  };

  if (isPhone) {
    return (
      <div className={styles.phoneLayout}>
        <MobileTopBar isMenuOpen={isDrawerOpen} onOpenMenu={() => setIsDrawerOpen(true)} />
        <main className={styles.content}>
          <Outlet />
        </main>
        <BottomNav entries={bottomNavEntries(entries, user)} activePath={activePath} />
        <NavDrawer
          isOpen={isDrawerOpen}
          onClose={() => setIsDrawerOpen(false)}
          sections={sections}
          activePath={activePath}
          isSettingsActive={isSettingsActive}
          {...session}
        />
      </div>
    );
  }

  return (
    <div className={styles.layout}>
      <Sidebar sections={sections} activePath={activePath} {...session} />
      <div className={styles.main}>
        <TopBar breadcrumb={breadcrumbFor(pathname)} isSettingsActive={isSettingsActive} />
        <main className={styles.content}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
