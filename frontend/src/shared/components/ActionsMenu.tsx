import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { MoreHorizontal } from 'lucide-react';
import styles from './ActionsMenu.module.css';

/** One option of the menu. */
export interface ActionsMenuItem {
  /** Visible text of the option. */
  label: string;
  /** Optional icon shown before the text. */
  icon?: ReactNode;
  /** Called when the option is chosen; the menu closes first. */
  onSelect: () => void;
  /** `danger` paints destructive options (such as deleting) in the error color. */
  tone?: 'default' | 'danger';
}

/** Props of the actions menu. */
export interface ActionsMenuProps {
  /** Accessible name of the trigger and the menu, naming the row (e.g. "Acciones de …"). */
  label: string;
  /** Options, in display order. */
  items: readonly ActionsMenuItem[];
}

/** Where the open menu is drawn, relative to the viewport. */
interface MenuPosition {
  top: number;
  right: number;
}

/** Gap between the trigger and the menu, in pixels. */
const MENU_OFFSET = 4;

/**
 * "⋯" button that groups a row's actions in a small menu.
 *
 * @remarks
 * The menu is drawn in `document.body` with fixed position under the trigger,
 * so containers with `overflow: hidden` (such as `DataTable`) cannot cut it.
 * It follows the WAI-ARIA menu button pattern: the arrows, Home and End move
 * between options, and Escape or Tab close it and return focus to the trigger.
 * A click outside, scrolling or resizing the window also close it, so it never
 * floats away from its row.
 *
 * @param props - Menu properties.
 */
export function ActionsMenu({ label, items }: ActionsMenuProps) {
  const [position, setPosition] = useState<MenuPosition | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);
  const menuId = useId();
  const isOpen = position !== null;

  /** Returns the option buttons in display order. */
  function menuItems(): HTMLButtonElement[] {
    return Array.from(
      menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? [],
    );
  }

  /** Opens the menu under the trigger, aligned to its right edge. */
  function open() {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (rect === undefined) return;
    setPosition({ top: rect.bottom + MENU_OFFSET, right: window.innerWidth - rect.right });
  }

  /** Closes the menu, optionally giving focus back to the trigger. */
  function close(returnFocus: boolean) {
    setPosition(null);
    if (returnFocus) triggerRef.current?.focus();
  }

  // The first option receives focus when the menu opens. `preventScroll`
  // keeps the focus change from firing the scroll listener below.
  useEffect(() => {
    if (isOpen) menuItems()[0]?.focus({ preventScroll: true });
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    /** Closes on a press outside both the trigger and the menu. */
    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (!menuRef.current?.contains(target) && !triggerRef.current?.contains(target)) {
        setPosition(null);
      }
    }
    /** Closes when the page moves, since the menu has a fixed position. */
    function handleViewportChange() {
      setPosition(null);
    }
    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('resize', handleViewportChange);
    window.addEventListener('scroll', handleViewportChange, true);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('resize', handleViewportChange);
      window.removeEventListener('scroll', handleViewportChange, true);
    };
  }, [isOpen]);

  /** Keyboard navigation inside the open menu. */
  function handleMenuKeyDown(event: KeyboardEvent<HTMLUListElement>) {
    const options = menuItems();
    const current = options.indexOf(document.activeElement as HTMLButtonElement);
    const focusAt = (index: number) =>
      options[(index + options.length) % options.length]?.focus({ preventScroll: true });

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        focusAt(current + 1);
        break;
      case 'ArrowUp':
        event.preventDefault();
        focusAt(current - 1);
        break;
      case 'Home':
        event.preventDefault();
        focusAt(0);
        break;
      case 'End':
        event.preventDefault();
        focusAt(options.length - 1);
        break;
      case 'Escape':
      case 'Tab':
        event.preventDefault();
        close(true);
        break;
      default:
        break;
    }
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={styles.trigger}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={isOpen ? menuId : undefined}
        onClick={() => (isOpen ? close(false) : open())}
      >
        <MoreHorizontal size={18} aria-hidden="true" />
      </button>
      {position !== null &&
        createPortal(
          <ul
            ref={menuRef}
            id={menuId}
            role="menu"
            aria-label={label}
            className={styles.menu}
            style={{ top: position.top, right: position.right }}
            onKeyDown={handleMenuKeyDown}
          >
            {items.map((item) => (
              <li key={item.label} role="none">
                <button
                  type="button"
                  role="menuitem"
                  tabIndex={-1}
                  className={[styles.item, item.tone === 'danger' ? styles.danger : '']
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => {
                    close(true);
                    item.onSelect();
                  }}
                >
                  {item.icon !== undefined && (
                    <span className={styles.icon} aria-hidden="true">
                      {item.icon}
                    </span>
                  )}
                  {item.label}
                </button>
              </li>
            ))}
          </ul>,
          document.body,
        )}
    </>
  );
}
