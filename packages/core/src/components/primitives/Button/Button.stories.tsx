import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { Button } from './Button';

const meta = {
  title: 'Primitives/Button',
  component: Button,
  args: { children: 'Apply', onClick: fn() },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { variant: 'primary' } };
export const Secondary: Story = { args: { variant: 'secondary', children: 'Cancel' } };
export const Disabled: Story = { args: { variant: 'primary', disabled: true } };
/** Submitting: a spinner over the label; the width stays the same. */
export const Loading: Story = { args: { variant: 'primary', loading: true } };
export const Pair: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
      <Button {...args} variant="secondary">
        Cancel
      </Button>
      <Button {...args} variant="primary">
        Save
      </Button>
    </div>
  ),
};
