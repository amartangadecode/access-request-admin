import type { Meta, StoryObj } from '@storybook/react-vite';
import { Input } from './Input';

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

const meta = {
  title: 'Primitives/Input',
  component: Input,
  args: { label: 'Name', placeholder: 'Enter a name' },
} satisfies Meta<typeof Input>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Search: Story = {
  args: { label: 'Search', hideLabel: true, type: 'search', placeholder: 'Search by name or ID', icon: <SearchIcon /> },
};
export const Disabled: Story = { args: { disabled: true, value: 'Read only value' } };
