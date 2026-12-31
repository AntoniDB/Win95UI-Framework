import { expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Toolbar, ToolButton, ToolbarSeparator } from '../src';

it('Toolbar names, toggles and moves between its buttons', () => {
  const onClick = vi.fn();
  render(
    <Toolbar>
      <ToolButton icon="*" tooltip="Run" onClick={onClick} />
      <ToolButton label="Stop" disabled />
      <ToolbarSeparator />
      <ToolButton label="Wrap" pressed />
    </Toolbar>
  );
  const run = screen.getByRole('button', { name: 'Run' });
  const wrap = screen.getByRole('button', { name: 'Wrap', pressed: true });
  expect(run.hasAttribute('aria-pressed')).toBe(false);
  fireEvent.click(run);
  expect(onClick).toHaveBeenCalledTimes(1);
  run.focus();
  fireEvent.keyDown(run, { key: 'ArrowRight' }); // skips the disabled one
  expect(document.activeElement).toBe(wrap);
  fireEvent.keyDown(wrap, { key: 'ArrowRight' });
  expect(document.activeElement).toBe(run);
});
