import type { Meta, StoryObj } from '@storybook/react-vite';
import { Badge } from './Badge';

const meta = { title: 'Components/Badge', component: Badge, args: { children: 'Pending' } } satisfies Meta<typeof Badge>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Tones: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
      <Badge>Cancelled</Badge>
      <Badge tone="info">Pending</Badge>
      <Badge tone="success">Approved</Badge>
      <Badge tone="warning">Due soon</Badge>
      <Badge tone="danger">Denied</Badge>
    </div>
  ),
};
