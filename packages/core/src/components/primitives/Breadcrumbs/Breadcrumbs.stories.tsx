import type { Meta, StoryObj } from '@storybook/react-vite';
import { Breadcrumbs } from './Breadcrumbs';

const meta = {
  title: 'Primitives/Breadcrumbs',
  component: Breadcrumbs,
  args: {
    label: 'Breadcrumb',
    items: [{ label: 'Resources', href: '#resources' }, { label: 'Payroll Export' }],
  },
} satisfies Meta<typeof Breadcrumbs>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const ThreeLevels: Story = {
  args: { items: [{ label: 'Admin', href: '#a' }, { label: 'Resources', href: '#r' }, { label: 'Payroll Export' }] },
};
