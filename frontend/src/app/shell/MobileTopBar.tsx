import { Menu } from 'lucide-react';
import { Link } from 'react-router-dom';
import { messages } from '../../shared/i18n/messages';
import { ShellBrand } from './ShellBrand';
import styles from './MobileTopBar.module.css';

/** Props of the phone top bar. */
export interface MobileTopBarProps {
  /** Whether the navigation drawer is open (for `aria-expanded`). */
  isMenuOpen: boolean;
  /** Opens the navigation drawer. */
  onOpenMenu: () => void;
}

/**
 * Phone top bar: the ☰ button that opens the drawer and the brand (link to
 * Inicio). Nothing on the right, as in the mobile prototype.
 *
 * @param props - Top bar properties.
 */
export function MobileTopBar({ isMenuOpen, onOpenMenu }: MobileTopBarProps) {
  return (
    <header className={styles.topBar}>
      <button
        type="button"
        className={styles.menuButton}
        onClick={onOpenMenu}
        aria-label={messages.shell.openMenu}
        aria-haspopup="dialog"
        aria-expanded={isMenuOpen}
      >
        <Menu size={22} aria-hidden="true" />
      </button>
      <Link to="/" className={styles.brand}>
        <ShellBrand />
      </Link>
    </header>
  );
}
