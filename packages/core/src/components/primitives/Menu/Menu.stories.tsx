import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { Menu } from './Menu';

const meta = {
  title: 'Primitives/Menu',
  component: Menu,
  args: {
    trigger: 'Options',
    items: [
      { id: 'edit', label: 'Edit', onSelect: fn() },
      { id: 'duplicate', label: 'Duplicate', onSelect: fn() },
      { id: 'archive', label: 'Archive', onSelect: fn() },
    ],
  },
} satisfies Meta<typeof Menu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const AlignEnd: Story = {
  args: { align: 'end' },
  decorators: [(Story) => <div style={{ display: 'flex', justifyContent: 'flex-end' }}>{Story()}</div>],
};
