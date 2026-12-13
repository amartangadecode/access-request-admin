import type { ReactNode } from 'react';
import { cx } from '../../../utils/cx';
import styles from './Button.module.css';
import type { ButtonProps } from './Button.types';

export function Button({ variant = 'secondary', type = 'button', className, ...rest }: ButtonProps): ReactNode {
  // type defaults to "button" so a Button never submits a form by accident.
  return <button {...rest} type={type} data-variant={variant} className={cx(styles.button, className)} />;
}
