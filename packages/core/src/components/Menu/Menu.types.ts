import type { ComponentPropsWithoutRef, ReactNode } from 'react';

export interface MenuItem {
  id: string;
  /** Visible text; also used for type-ahead. */
  label: string;
  onSelect: () => void;
}

export interface MenuProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  /** Content of the trigger button; its text is the button's accessible name. */
  trigger: ReactNode;
  items: MenuItem[];
  /** Below the trigger, lined up with its start or end edge. Ignored for placement 'right-end'. */
  align?: 'start' | 'end';
  /**
   * 'bottom' (default): popup opens below the trigger.
   * 'right-end': opens beside it, bottom edges aligned (e.g. an account menu
   * at the foot of a sidebar, where opening downward would leave the screen).
   */
  placement?: 'bottom' | 'right-end';
  /** Show the chevron after the trigger content. Default true. */
  showIndicator?: boolean;
}
