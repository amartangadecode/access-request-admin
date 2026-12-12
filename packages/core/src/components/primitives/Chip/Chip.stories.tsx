import type { Meta, StoryObj } from '@storybook/react-vite';
import { Chip } from './Chip';

const meta = { title: 'Primitives/Chip', component: Chip, args: { label: 'Open', count: 12 } } satisfies Meta<typeof Chip>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Pressed: Story = { args: { pressed: true } };
export const WithoutCount: Story = { args: { count: undefined, tone: 'danger' } };
export const Tones: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
      <Chip label="Open" count={20} pressed />
      <Chip label="Conflicts" count={4} tone="danger" />
      <Chip label="Escalated" count={2} tone="warning" />
      <Chip label="Loading" />
    </div>
  ),
};
