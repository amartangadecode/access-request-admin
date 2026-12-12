import { useId, type ReactNode } from 'react';
import utilities from '../../../design-system/utilities.module.css';
import { cx } from '../../../utils/cx';
import styles from './Select.module.css';
import type { SelectProps } from './Select.types';

/**
 * Native <select>, restyled. Keyboard, screen-reader and mobile pickers all
 * come from the platform; a custom listbox would have to rebuild them.
 */
export function Select({ label, hideLabel = false, options, id, className, ...rest }: SelectProps): ReactNode {
  const generatedId = useId();
  const selectId = id ?? generatedId;

  return (
    <div className={cx(styles.field, className)}>
      <label htmlFor={selectId} className={hideLabel ? utilities.visuallyHidden : styles.label}>
        {label}
      </label>
      <div className={styles.control}>
        <select {...rest} id={selectId} className={styles.select}>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <svg className={styles.chevron} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
          <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </div>
  );
}
