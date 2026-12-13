import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Button } from '../Button/Button';
import { Dialog } from './Dialog';

const meta = { title: 'Primitives/Dialog', component: Dialog } satisfies Meta<typeof Dialog>;
export default meta;
type Story = StoryObj<typeof meta>;

function Demo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="primary" onClick={() => setOpen(true)}>
        Open dialog
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Archive resource"
        description="It will no longer be requestable."
        closeLabel="Close"
        footer={
          <>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={() => setOpen(false)}>
              Archive
            </Button>
          </>
        }
      >
        <p>Esc, the backdrop or × close it; focus returns to the button.</p>
      </Dialog>
    </>
  );
}

export const Default: Story = {
  args: { open: false, onClose: () => {}, title: '', closeLabel: 'Close' },
  render: () => <Demo />,
};

/** A submit in flight: the whole dialog is covered and can't be used or closed. */
export const Busy: Story = {
  args: {
    open: true,
    busy: true,
    onClose: () => {},
    title: 'Approve AR-20518',
    closeLabel: 'Close',
    children: <p>One justification is recorded on every selected request.</p>,
    footer: (
      <>
        <Button>Cancel</Button>
        <Button variant="primary">Approve</Button>
      </>
    ),
  },
};
