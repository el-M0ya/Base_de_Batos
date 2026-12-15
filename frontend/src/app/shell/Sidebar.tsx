import { Link } from 'react-router-dom';
import { messages } from '../../shared/i18n/messages';
import type { UserRole } from '../../shared/types/roles';
import type { MenuSection } from './menu';
import { NavSections } from './NavSections';
import { ShellBrand } from './ShellBrand';
import { UserCard } from './UserCard';
import styles from './Sidebar.module.css';

/** Props of the desktop sidebar. */
export interface SidebarProps {
  /** Menu groups visible for the session. */
  sections: MenuSection[];
  /** Path of the entry to highlight. */
  activePath: string | undefined;
  /** Email of the signed-in user. */
  email: string;
  /** Role of the session (color of the role name). */
  role: UserRole;
  /** Role name to show under the email. */
  roleName: string;
  /** Ends the session. */
  onLogout: () => void;
}

/**
 * Full-height desktop sidebar: brand (link to Inicio), grouped menu and the
 * session card pinned to the bottom.
 *
 * @remarks
 * The menu scrolls on its own when it does not fit (short windows), so the
 * session card always stays visible.
 *
 * @param props - Sidebar properties.
 */
export function Sidebar({ sections, activePath, email, role, roleName, onLogout }: SidebarProps) {
  return (
    <aside className={styles.sidebar}>
      <Link to="/" className={styles.brand}>
        <ShellBrand />
      </Link>
      <nav className={styles.menu} aria-label={messages.shell.mainNavigation}>
        <NavSections sections={sections} activePath={activePath} />
      </nav>
      <div className={styles.footer}>
        <UserCard email={email} role={role} roleName={roleName} onLogout={onLogout} />
      </div>
    </aside>
  );
}
