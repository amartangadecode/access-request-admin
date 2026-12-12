import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from '../../primitives/Button/Button';
import { Input } from '../../primitives/Input/Input';
import { Select } from '../../primitives/Select/Select';
import { useDebouncedCallback } from '../../../hooks/useDebouncedCallback';
import styles from './Filter.module.css';
import { FILTER_KIND, type FilterProps, type FilterValues, type SearchField as SearchFieldDef } from './Filter.types';

const DEFAULT_DEBOUNCE_MS = 300;

const normalize = (raw: string): string | undefined => raw.trim() || undefined;

export function Filter({ label, fields, values, onChange, onReset, resetLabel }: FilterProps): ReactNode {
  // Debounced search emits after later renders; always merge into the latest values.
  const valuesRef = useRef(values);
  valuesRef.current = values;

  const emit = (id: string, value: string | undefined) => {
    const next: FilterValues = { ...valuesRef.current, [id]: value };
    onChange(next, { id, value });
  };

  const anyActive = fields.some((field) => values[field.id] !== undefined);

  return (
    // biome-ignore lint/a11y/useSemanticElements: a form, so Enter submits; role="search" names it as the search landmark.
    <form
      role="search"
      aria-label={label}
      className={styles.root}
      // Enter in the search box submits; the search field flushes on its own.
      onSubmit={(event) => event.preventDefault()}
    >
      {fields.map((field) =>
        field.kind === FILTER_KIND.SEARCH ? (
          <SearchField key={field.id} field={field} value={values[field.id]} onCommit={(v) => emit(field.id, v)} />
        ) : (
          <Select
            key={field.id}
            className={styles.select}
            label={field.label}
            hideLabel={field.hideLabel}
            options={field.options}
            value={values[field.id] ?? ''}
            onChange={(event) => emit(field.id, event.target.value || undefined)}
          />
        ),
      )}
      {/* Always rendered (disabled when idle) so the layout never shifts as filters change. */}
      {onReset && resetLabel && (
        <Button onClick={onReset} disabled={!anyActive}>
          {resetLabel}
        </Button>
      )}
    </form>
  );
}

interface SearchFieldProps {
  field: SearchFieldDef;
  value: string | undefined;
  onCommit: (value: string | undefined) => void;
}

/**
 * Keeps the typed text locally and emits it after a quiet period, so the
 * parent (and the API) see one change per pause, not one per keystroke.
 */
function SearchField({ field, value, onCommit }: SearchFieldProps): ReactNode {
  const [draft, setDraft] = useState(value ?? '');
  const lastCommitted = useRef(value);

  const commit = (raw: string) => {
    const next = normalize(raw);
    if (next === lastCommitted.current) return;
    lastCommitted.current = next;
    onCommit(next);
  };
  const debouncedCommit = useDebouncedCallback(commit, field.debounceMs ?? DEFAULT_DEBOUNCE_MS);

  // External change (back button, reset, shared link): adopt it and drop any
  // pending emit. Our own commits come back equal to lastCommitted and are ignored,
  // so text typed after a commit is never overwritten.
  useEffect(() => {
    if (value === lastCommitted.current) return;
    debouncedCommit.cancel();
    lastCommitted.current = value;
    setDraft(value ?? '');
  }, [value, debouncedCommit]);

  return (
    <Input
      className={styles.search}
      type="search"
      label={field.label}
      hideLabel={field.hideLabel}
      placeholder={field.placeholder}
      icon={field.icon}
      value={draft}
      onChange={(event) => {
        setDraft(event.target.value);
        debouncedCommit(event.target.value);
      }}
      onKeyDown={(event) => {
        // Enter applies immediately instead of waiting for the debounce.
        if (event.key === 'Enter') {
          debouncedCommit.cancel();
          commit(event.currentTarget.value);
        }
      }}
    />
  );
}
