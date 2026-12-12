import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn } from 'storybook/test';
import { Filter } from './Filter';
import type { FilterField, FilterProps, FilterValues } from './Filter.types';

const SearchIcon = () => (
  <svg
    aria-hidden="true"
    focusable="false"
    viewBox="0 0 16 16"
    width="100%"
    height="100%"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
  >
    <circle cx="7" cy="7" r="4.5" />
    <path d="M10.5 10.5 14 14" strokeLinecap="round" />
  </svg>
);

const fields: FilterField[] = [
  { kind: 'search', id: 'search', label: 'Search', hideLabel: true, placeholder: 'Name or ID', icon: <SearchIcon /> },
  {
    kind: 'select',
    id: 'state',
    label: 'State',
    options: [
      { value: '', label: 'All states' },
      { value: 'OPEN', label: 'Open' },
      { value: 'CLOSED', label: 'Closed' },
    ],
  },
  {
    kind: 'select',
    id: 'kind',
    label: 'Kind',
    options: [
      { value: '', label: 'All kinds' },
      { value: 'APP', label: 'Application' },
      { value: 'ROLE', label: 'Role' },
    ],
  },
];

// Stateful wrapper: the story owns the values, exactly like a real page would.
function Controlled(props: FilterProps) {
  const [values, setValues] = useState<FilterValues>(props.values);
  return (
    <Filter
      {...props}
      values={values}
      onChange={(next, change) => {
        setValues(next);
        props.onChange(next, change);
      }}
      onReset={() => {
        setValues({});
        props.onReset?.();
      }}
    />
  );
}

const meta = {
  title: 'Composite/Filter',
  component: Filter,
  render: (args) => <Controlled {...args} />,
  args: {
    label: 'Filter resources',
    fields,
    values: {},
    onChange: fn(),
    onReset: fn(),
    resetLabel: 'Clear filters',
  },
} satisfies Meta<typeof Filter>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Prepopulated: Story = { args: { values: { search: 'payroll', state: 'OPEN' } } };
