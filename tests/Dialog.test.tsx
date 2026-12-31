import { StrictMode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Dialog, MessageBox } from '../src';

function Demo({ autoFocus = false }: { autoFocus?: boolean }) {
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>open</button>
      <Dialog open={open} title="Connect" onClose={() => setOpen(false)} footer={<button>ok</button>}>
        <input aria-label="host" />
        <input aria-label="user" autoFocus={autoFocus} />
        <button onClick={() => setConfirm(true)}>ask</button>
      </Dialog>
      <MessageBox open={confirm} title="Sure?" buttons={['Yes', 'No']} onClose={() => setConfirm(false)} />
    </>
  );
}

const focused = () => document.activeElement as HTMLElement;

describe('Dialog', () => {
  for (const Wrapper of [({ children }: any) => children, StrictMode]) {
    const mode = Wrapper === StrictMode ? ' (StrictMode)' : '';
    it(`focuses the first field and returns focus on Escape${mode}`, async () => {
      const user = userEvent.setup();
      render(<Wrapper><Demo /></Wrapper>);
      await user.click(screen.getByText('open'));
      expect(focused()).toBe(screen.getByLabelText('host'));
      await user.keyboard('{Escape}');
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(focused()).toBe(screen.getByText('open'));
    });
    it(`respects autoFocus${mode}`, async () => {
      const user = userEvent.setup();
      render(<Wrapper><Demo autoFocus /></Wrapper>);
      await user.click(screen.getByText('open'));
      expect(focused()).toBe(screen.getByLabelText('user'));
      await user.keyboard('{Escape}');
      expect(focused()).toBe(screen.getByText('open'));
    });
  }

  it('keeps Tab inside', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByText('open'));
    await user.tab({ shift: true });
    expect(focused().getAttribute('aria-label')).toBe('Close');
    await user.tab({ shift: true });
    expect(focused()).toBe(screen.getByText('ok'));
    await user.tab();
    expect(focused().getAttribute('aria-label')).toBe('Close');
  });

  it('does not close from its buttons', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Dialog open title="t" onClose={onClose} footer={<button>save</button>} />);
    await user.click(screen.getByText('save'));
    expect(onClose).not.toHaveBeenCalled();
    await user.click(screen.getByLabelText('Close'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('Escape closes a MessageBox on top first, and focus comes back to the dialog', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    await user.click(screen.getByText('open'));
    await user.click(screen.getByText('ask'));
    expect(focused()).toBe(screen.getByText('Yes'));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(focused()).toBe(screen.getByText('ask'));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('closes only the inner one when both open at once, nested', () => {
    const outer = vi.fn();
    const inner = vi.fn();
    render(
      <Dialog open title="outer" onClose={outer}>
        <Dialog open title="inner" onClose={inner} />
      </Dialog>
    );
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(inner).toHaveBeenCalledTimes(1);
    expect(outer).not.toHaveBeenCalled();
  });

  it('ignores an Escape already used by its content', () => {
    const onClose = vi.fn();
    render(
      <Dialog open title="t" onClose={onClose}>
        <input aria-label="x" onKeyDown={(e) => e.preventDefault()} />
      </Dialog>
    );
    act(() => void fireEvent.keyDown(screen.getByLabelText('x'), { key: 'Escape' }));
    expect(onClose).not.toHaveBeenCalled();
  });
});
