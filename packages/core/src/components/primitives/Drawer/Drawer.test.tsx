import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Dialog } from '../Dialog/Dialog';
import { Drawer } from './Drawer';

function Harness({
  onClose = vi.fn(),
  dismissible = true,
  nested = false,
}: {
  onClose?: () => void;
  dismissible?: boolean;
  nested?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open
      </button>
      <Drawer
        open={open}
        onClose={() => {
          onClose();
          setOpen(false);
        }}
        title="Details"
        closeLabel="Close drawer"
        dismissible={dismissible}
        footer={<button type="button">Act</button>}
      >
        <p>Body</p>
        {nested && (
          <Dialog open onClose={() => {}} title="Confirm" closeLabel="Close confirm">
            <p>Inner</p>
          </Dialog>
        )}
      </Drawer>
    </>
  );
}

/** Opened without an opener (e.g. from the URL), with a row link to land on afterwards. */
function OpenedFromUrl() {
  const [open, setOpen] = useState(true);
  return (
    <>
      <a href="#row">Row link</a>
      {open && (
        <Drawer
          open
          onClose={() => setOpen(false)}
          title="Details"
          closeLabel="Close drawer"
          finalFocus={() => document.querySelector<HTMLElement>('a[href="#row"]')}
        >
          <p>Body</p>
        </Drawer>
      )}
    </>
  );
}

const cancel = (el: HTMLElement) => fireEvent(el, new Event('cancel', { cancelable: true }));

describe('Drawer', () => {
  it('opens as a modal named by its title, with focus on the title', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole('button', { name: 'Open' }));
    const drawer = screen.getByRole('dialog', { name: 'Details' });
    expect(drawer).toHaveAttribute('open');
    expect(screen.getByRole('heading', { name: 'Details' })).toHaveFocus();
    expect(drawer).toHaveTextContent('Body');
    expect(screen.getByRole('button', { name: 'Act' })).toBeInTheDocument();
  });

  it('Esc closes it and returns focus to the opener', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const opener = screen.getByRole('button', { name: 'Open' });
    await user.click(opener);
    cancel(screen.getByRole('dialog', { name: 'Details' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it('finalFocus decides where focus goes on close, e.g. when it opened without an opener', () => {
    render(<OpenedFromUrl />);
    cancel(screen.getByRole('dialog', { name: 'Details' }));
    expect(screen.getByRole('link', { name: 'Row link' })).toHaveFocus();
  });

  it('the close button and a backdrop click close it', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<Harness onClose={onClose} />);
    await user.click(screen.getByRole('button', { name: 'Open' }));
    await user.click(screen.getByRole('button', { name: 'Close drawer' }));
    await user.click(screen.getByRole('button', { name: 'Open' }));
    fireEvent.click(screen.getByRole('dialog', { name: 'Details' }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('clicks inside the content do not close it', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<Harness onClose={onClose} />);
    await user.click(screen.getByRole('button', { name: 'Open' }));
    await user.click(screen.getByText('Body'));
    expect(onClose).not.toHaveBeenCalled();
  });

  it('Esc in a nested dialog does not close the drawer', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<Harness onClose={onClose} nested />);
    await user.click(screen.getByRole('button', { name: 'Open' }));
    cancel(screen.getByRole('dialog', { name: 'Confirm' }));
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog', { name: 'Details' })).toBeInTheDocument();
  });

  it('renders header actions before the close button', () => {
    render(<Drawer open onClose={() => {}} title="Details" closeLabel="Close drawer" headerActions={<a href="/full">Open full page</a>} />);
    const action = screen.getByRole('link', { name: 'Open full page' });
    expect(
      action.compareDocumentPosition(screen.getByRole('button', { name: 'Close drawer' })) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('cannot be dismissed while not dismissible', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<Harness onClose={onClose} dismissible={false} />);
    await user.click(screen.getByRole('button', { name: 'Open' }));
    cancel(screen.getByRole('dialog', { name: 'Details' }));
    expect(screen.getByRole('button', { name: 'Close drawer' })).toBeDisabled();
    expect(onClose).not.toHaveBeenCalled();
  });
});
