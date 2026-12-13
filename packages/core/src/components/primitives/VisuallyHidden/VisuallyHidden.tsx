import type { ReactNode } from 'react';
import utilities from '../../../design-system/utilities.module.css';
import { cx } from '../../../utils/cx';
import type { VisuallyHiddenProps } from './VisuallyHidden.types';

/**
 * Text for screen readers only: an icon button's name, or a live region
 * (role="status") announcing what just happened.
 */
export function VisuallyHidden({ className, ...rest }: VisuallyHiddenProps): ReactNode {
  return <span {...rest} className={cx(utilities.visuallyHidden, className)} />;
}
