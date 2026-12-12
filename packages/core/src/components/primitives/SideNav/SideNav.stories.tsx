import type { Meta, StoryObj } from '@storybook/react-vite';
import { SideNav } from './SideNav';

const Icon = ({ d }: { d: string }) => (
  <svg
    aria-hidden="true"
    focusable="false"
    viewBox="0 0 20 20"
    width="100%"
    height="100%"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d={d} />
  </svg>
);

const meta = {
  title: 'Primitives/SideNav',
  component: SideNav,
  parameters: { layout: 'fullscreen' },
  decorators: [(Story) => <div style={{ height: '20rem' }}>{Story()}</div>],
  args: {
    label: 'Main',
    items: [
      { label: 'Resources', href: '#resources', current: true, icon: <Icon d="M3 5h14M3 10h14M3 15h9" /> },
      { label: 'Settings', href: '#settings', placement: 'end', icon: <Icon d="M10 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" /> },
    ],
  },
} satisfies Meta<typeof SideNav>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
/** Hover or Tab onto an icon to see its label. */
export const Rail: Story = { args: { variant: 'rail' } };
export const WithoutIcons: Story = {
  args: {
    items: [
      { label: 'Resources', href: '#r', current: true },
      { label: 'Settings', href: '#s' },
    ],
  },
};
