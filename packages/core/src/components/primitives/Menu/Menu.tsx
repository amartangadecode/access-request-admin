import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { cx } from '../../../utils/cx';
import styles from './Menu.module.css';
import type { MenuProps } from './Menu.types';

/**
 * Menu button (WAI-ARIA APG pattern).
 * Trigger: Enter/Space/↓ open on the first item, ↑ opens on the last.
 * Menu: ↑/↓ move and wrap, Home/End jump, a letter jumps to the next item
 * starting with it, Esc closes and returns focus, Tab closes and moves on.
 */
export function Menu({
  trigger,
  items,
  align = 'start',
  placement = 'bottom',
  showIndicator = true,
  className,
  ...rest
}: MenuProps): ReactNode {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const baseId = useId();
  const triggerId = `${baseId}-trigger`;
  const menuId = `${baseId}-menu`;
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const openAt = (index: number) => {
    if (items.length === 0) return;
    setActiveIndex(index);
    setOpen(true);
  };

  const close = (returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) triggerRef.current?.focus();
  };

  // Focus follows the active item while open.
  useEffect(() => {
    if (open) itemRefs.current[activeIndex]?.focus();
  }, [open, activeIndex]);

  // A press anywhere outside closes without moving focus.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  const onTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    // Enter and Space arrive as a click on the native button.
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      openAt(0);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      openAt(items.length - 1);
    }
  };

  const onMenuKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    const last = items.length - 1;
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        setActiveIndex((i) => (i === last ? 0 : i + 1));
        break;
      case 'ArrowUp':
        event.preventDefault();
        setActiveIndex((i) => (i === 0 ? last : i - 1));
        break;
      case 'Home':
        event.preventDefault();
        setActiveIndex(0);
        break;
      case 'End':
        event.preventDefault();
        setActiveIndex(last);
        break;
      case 'Escape':
        event.preventDefault();
        close(true);
        break;
      case 'Tab':
        // Focus the trigger first; the browser's Tab then moves on from there.
        close(true);
        break;
      default:
        if (event.key.length === 1 && event.key.trim()) {
          const char = event.key.toLowerCase();
          for (let step = 1; step <= items.length; step++) {
            const index = (activeIndex + step) % items.length;
            if (items[index]?.label.toLowerCase().startsWith(char)) {
              setActiveIndex(index);
              break;
            }
          }
        }
    }
  };

  return (
    <div {...rest} ref={rootRef} className={cx(styles.root, className)}>
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        className={styles.trigger}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => (open ? close(false) : openAt(0))}
        onKeyDown={onTriggerKeyDown}
      >
        {trigger}
        {showIndicator && (
          <svg className={styles.chevron} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
            <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </button>
      {open && (
        <ul
          id={menuId}
          // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: the ARIA menu pattern: a list of menuitems, with roving focus handled here.
          role="menu"
          aria-labelledby={triggerId}
          className={styles.menu}
          data-align={align}
          data-placement={placement}
          onKeyDown={onMenuKeyDown}
        >
          {items.map((item, index) => (
            <li key={item.id} role="none">
              <button
                ref={(el) => {
                  itemRefs.current[index] = el;
                }}
                type="button"
                role="menuitem"
                tabIndex={-1}
                className={styles.item}
                onClick={() => {
                  // Restore focus before the action, so an action that opens
                  // a dialog can take focus from here.
                  close(true);
                  item.onSelect();
                }}
              >
                {item.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
