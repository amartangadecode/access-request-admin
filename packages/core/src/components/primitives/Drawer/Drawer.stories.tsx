import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Button } from '../Button/Button';
import { Drawer } from './Drawer';

const meta = { title: 'Primitives/Drawer', component: Drawer, parameters: { layout: 'padded' } } satisfies Meta<typeof Drawer>;
export default meta;
type Story = StoryObj<typeof meta>;

function Demo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="primary" onClick={() => setOpen(true)}>
        Open drawer
      </Button>
      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title="Resource details"
        closeLabel="Close"
        footer={
          <>
            <Button variant="primary">Save</Button>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
          </>
        }
      >
        {Array.from({ length: 30 }, (_, i) => (
          <p key={i}>Scrollable content line {i + 1}.</p>
        ))}
      </Drawer>
    </>
  );
}

export const Default: Story = {
  args: { open: false, onClose: () => {}, title: '', closeLabel: 'Close' },
  render: () => <Demo />,
};
