import { useEffect, useRef, type MouseEvent, type SyntheticEvent } from 'react';
import { Settings, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { messages } from '../../shared/i18n/messages';
import type { UserRole } from '../../shared/types/roles';
import { SETTINGS_PATH } from '../routes';
import type { MenuSection } from './menu';
import { NavSections } from './NavSections';
import { ShellBrand } from './ShellBrand';
import { UserCard } from './UserCard';
import styles from './NavDrawer.module.css';

/** Props of the phone navigation drawer. */
export interface NavDrawerProps {
  /** Whether the drawer is open. The layout owns this state. */
  isOpen: boolean;
  /** Asks to close it (✕, Escape, tap outside or a chosen link). */
  onClose: () => void;
  /** Menu groups visible for the session. */
  sections: MenuSection[];
  /** Path of the entry to highlight. */
  activePath: string | undefined;
  /** Whether the Configuración page is open (highlights its link). */
  isSettingsActive: boolean;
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
 * Phone navigation drawer: slides in from the left with the full grouped
 * menu and the session card, over a dimmed page.
 *
 * @remarks
 * Built like the shared `Modal`, on the native `<dialog>`: `showModal()`
 * traps the focus inside, Escape closes it and the focus goes back to the
 * ☰ button. It never closes by itself; it calls `onClose` and the layout
 * sets `isOpen` to false. Choosing a link also closes it, so the new page is
 * visible at once.
 *
 * Phones have no top bar icons, so the "Configuración" link sits here, just
 * above the session card.
 *
 * @param props - Drawer properties.
 */
export function NavDrawer({
  isOpen,
  onClose,
  sections,
  activePath,
  isSettingsActive,
  email,
  role,
  roleName,
  onLogout,
}: NavDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  // Keep the real dialog in sync with the `isOpen` prop.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog === null) return;
    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  // Escape fires "cancel": let the layout decide through onClose.
  function handleCancel(event: SyntheticEvent<HTMLDialogElement>) {
    event.preventDefault();
    onClose();
  }

  // A tap on the dimmed area has the <dialog> itself as target.
  function handleClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === dialogRef.current) onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      className={styles.drawer}
      aria-label={messages.shell.menu}
      onCancel={handleCancel}
      onClick={handleClick}
    >
      {isOpen && (
        <div className={styles.panel}>
          <div className={styles.header}>
            <ShellBrand />
            <button
              type="button"
              className={styles.close}
              onClick={onClose}
              aria-label={messages.shell.closeMenu}
              title={messages.shell.closeMenu}
            >
              <X size={22} aria-hidden="true" />
            </button>
          </div>
          <nav className={styles.menu} aria-label={messages.shell.mainNavigation}>
            <NavSections
              sections={sections}
              activePath={activePath}
              size="touch"
              onNavigate={onClose}
            />
          </nav>
          <div className={styles.footer}>
            <Link
              to={SETTINGS_PATH}
              className={
                isSettingsActive ? `${styles.settingsLink} ${styles.active}` : styles.settingsLink
              }
              aria-current={isSettingsActive ? 'page' : undefined}
              onClick={onClose}
            >
              <Settings className={styles.settingsIcon} size={20} aria-hidden="true" />
              {messages.nav.settings}
            </Link>
            <UserCard email={email} role={role} roleName={roleName} onLogout={onLogout} />
          </div>
        </div>
      )}
    </dialog>
  );
}
