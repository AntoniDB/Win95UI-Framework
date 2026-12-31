import { useRef, useState } from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MenuBar, StartMenu, Taskbar } from '../src';

const items = [{ id: 'new', label: 'New' }];

describe('MenuBar', () => {
  const setup = async () => {
    const user = userEvent.setup();
    render(<><MenuBar menus={[{ id: 'file', label: 'File', items }]} /><p>outside</p></>);
    await user.click(screen.getByText('File'));
    expect(screen.getByText('New')).toBeTruthy();
    return user;
  };
  it('closes on an outside click', async () => {
    const user = await setup();
    await user.click(screen.getByText('outside'));
    expect(screen.queryByText('New')).toBeNull();
  });
  it('closes on Escape and gives focus back to the menu button', async () => {
    const user = await setup();
    await user.tab();
    await user.keyboard('{Escape}');
    expect(screen.queryByText('New')).toBeNull();
    expect(document.activeElement).toBe(screen.getByText('File'));
  });
});

describe('StartMenu', () => {
  function Demo({ custom = false }) {
    const [open, setOpen] = useState(false);
    const anchor = useRef<HTMLButtonElement>(null);
    const toggle = () => setOpen((o) => !o);
    return (
      <>
        <StartMenu open={open} items={items} onClose={() => setOpen(false)} anchorRef={anchor} />
        {custom ? <button ref={anchor} onClick={toggle}>Start</button> : <Taskbar startActive={open} onStartClick={toggle} />}
        <p>outside</p>
      </>
    );
  }
  for (const custom of [false, true]) {
    it(`toggles with ${custom ? 'a button in anchorRef' : 'the Taskbar button'} and closes outside`, async () => {
      const user = userEvent.setup();
      render(<Demo custom={custom} />);
      await user.click(screen.getByText('Start'));
      expect(screen.getByText('New')).toBeTruthy();
      await user.click(screen.getByText('Start'));
      expect(screen.queryByText('New')).toBeNull();
      await user.click(screen.getByText('Start'));
      await user.click(screen.getByText('outside'));
      expect(screen.queryByText('New')).toBeNull();
    });
  }
});
