import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Window } from '../src';
import type { WindowProps } from '../src';

const move = (el: Element, dx: number, dy: number) => {
  fireEvent.pointerDown(el, { button: 0, pointerId: 1, clientX: 0, clientY: 0 });
  fireEvent.pointerMove(el, { pointerId: 1, clientX: dx, clientY: dy });
  fireEvent.pointerUp(el, { pointerId: 1, clientX: dx, clientY: dy });
};
const handle = (edge: string) => document.querySelector(`.w95-window__handle--${edge}`)!;

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(300);
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(200);
  return () => vi.restoreAllMocks();
});

function Placed(props: Partial<WindowProps>) {
  const [position, setPosition] = useState({ x: 50, y: 60 });
  const [size, setSize] = useState({ width: 300, height: 200 });
  return (
    <Window title="w" resizable position={position} onPositionChange={setPosition} size={size} onSizeChange={setSize} {...props}>
      <p>body</p>
    </Window>
  );
}
const box = () => {
  const { left, top, width, height } = screen.getByRole('dialog').style;
  return [left, top, width, height].map(parseFloat);
};

describe('Window', () => {
  it('moves by the title bar', () => {
    render(<Placed />);
    move(screen.getByText('w').parentElement!, 10, -20);
    expect(box()).toEqual([60, 40, 300, 200]);
  });
  it('resizes from any side, keeping the opposite one in place', () => {
    render(<Placed minWidth={150} />);
    move(handle('se'), 30, 40);
    expect(box()).toEqual([50, 60, 330, 240]);
    move(handle('w'), -20, 0); // offsetWidth is mocked: always from 300
    expect(box().slice(0, 3)).toEqual([30, 60, 320]);
  });
  it('stops at the minimum without pushing the window', () => {
    render(<Placed minWidth={150} minHeight={100} />);
    move(handle('nw'), 500, 500);
    expect(box()).toEqual([200, 160, 150, 100]);
  });
  it('without position keeps its place and only grows right and down', () => {
    render(<Window title="w" resizable width={300} />);
    expect(document.querySelectorAll('.w95-window__handle')).toHaveLength(3);
    move(handle('e'), 25, 0);
    expect(screen.getByRole('dialog').style.width).toBe('325px');
    expect(screen.getByRole('dialog').style.position).toBe('');
  });
  it('draggable95 still works on its own', () => {
    render(<Window title="w" draggable95 />);
    move(screen.getByText('w').parentElement!, 5, 6);
    expect(screen.getByRole('dialog').style.transform).toBe('translate(5px, 6px)');
  });
  it('gets the focus when pressed anywhere', async () => {
    const onFocus = vi.fn();
    render(<Placed onFocus={onFocus} />);
    await userEvent.setup().click(screen.getByText('body'));
    expect(onFocus).toHaveBeenCalled();
  });
});
