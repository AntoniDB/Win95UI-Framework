import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { DiagramCanvas } from '../src';
import type { DiagramCanvasHandle, DiagramCanvasProps, DiagramNode } from '../src';
import { boundsOf, fit, nodeSize, route, rowCenter, zoomAt } from '../src/components/DiagramCanvas/geometry';

const nodes: DiagramNode[] = [
  { id: 'users', x: 0, y: 0, title: 'users', rows: [{ id: 'id', label: 'id', type: 'int', pk: true }] },
  { id: 'orders', x: 400, y: 50, title: 'orders <&">', rows: [{ id: 'id', label: 'id', pk: true }, { id: 'uid', label: 'user_id', type: 'int', fk: true }] },
];
const edges = [{ id: 'e', from: 'orders', fromRow: 'uid', to: 'users', toRow: 'id', label: 'fk_user' }];

describe('geometry', () => {
  const a = { x: 0, y: 0, width: 100, height: 50 };
  it('sizes nodes by their content', () => {
    const measure = (t: string) => t.length * 10;
    expect(nodeSize({ ...nodes[0], rows: [] }, measure).width).toBe(120);
    expect(nodeSize({ ...nodes[0], title: 'x'.repeat(30) }, measure).width).toBe(318);
    expect(rowCenter(nodes[1], 0, 'uid')).toBeLessThan(nodeSize(nodes[1], measure).height);
  });
  it('leaves by the sides that face each other', () => {
    const right = route(a, 10, { ...a, x: 300 }, 20);
    expect([right.fromSide, right.toSide, right.points[0].x, right.points[3].x]).toEqual([1, -1, 100, 300]);
    const left = route({ ...a, x: 300 }, 10, a, 20);
    expect([left.fromSide, left.toSide, left.points[0].x, left.points[3].x]).toEqual([-1, 1, 300, 100]);
  });
  it('goes around when the tables overlap or are the same', () => {
    const self = route(a, 10, a, 30);
    expect([self.fromSide, self.toSide]).toEqual([1, 1]);
    expect(self.points[1].x).toBeGreaterThan(100);
  });
  it('fits everything and never enlarges', () => {
    expect(fit(a, 1000, 1000).zoom).toBe(1);
    const view = fit({ x: 100, y: 0, width: 2000, height: 100 }, 1048, 500);
    expect(view).toEqual({ zoom: 0.5, pan: { x: 1100, y: 50 } });
    expect(boundsOf([])).toBeNull();
  });
  it('zooms around the pointer', () => {
    const before = { zoom: 1, pan: { x: 50, y: 50 } };
    const after = zoomAt(before, 2, 100, 0);
    // the point under the cursor is the same
    expect(after.pan.x + 100 / after.zoom).toBe(before.pan.x + 100 / before.zoom);
  });
});

describe('DiagramCanvas', () => {
  const setup = (props: Partial<DiagramCanvasProps> = {}) => {
    const ref = createRef<DiagramCanvasHandle>();
    render(<DiagramCanvas ref={ref} nodes={nodes} edges={edges} {...props} />);
    return { ref, users: screen.getByRole('button', { name: 'users' }) };
  };
  const drag = (el: Element, dx: number, dy: number, end = 'pointerUp' as 'pointerUp' | 'pointerCancel') => {
    fireEvent.pointerDown(el, { button: 0, pointerId: 1, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(el, { pointerId: 1, clientX: dx, clientY: dy });
    fireEvent[end](el, { pointerId: 1, clientX: dx, clientY: dy });
  };

  it('reports a move once, when dropped, in diagram units', () => {
    const onNodeMove = vi.fn();
    const { users } = setup({ onNodeMove, defaultZoom: 2 });
    fireEvent.pointerDown(users, { button: 0, pointerId: 1, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(users, { pointerId: 1, clientX: 40, clientY: 20 });
    expect(users.getAttribute('transform')).toBe('translate(20 10)');
    expect(onNodeMove).not.toHaveBeenCalled();
    fireEvent.pointerUp(users, { pointerId: 1, clientX: 40, clientY: 20 });
    expect(onNodeMove.mock.calls).toEqual([['users', 20, 10]]);
  });
  it('a cancelled drag does not move', () => {
    const onNodeMove = vi.fn();
    const { users } = setup({ onNodeMove });
    drag(users, 40, 20, 'pointerCancel');
    expect(onNodeMove).not.toHaveBeenCalled();
    expect(users.getAttribute('transform')).toBe('translate(0 0)');
  });
  it('selects, clears and activates', () => {
    const onSelect = vi.fn();
    const onNodeActivate = vi.fn();
    const { users } = setup({ onSelect, onNodeActivate });
    drag(users, 0, 0);
    expect(users.getAttribute('aria-pressed')).toBe('true');
    fireEvent.doubleClick(users);
    fireEvent.keyDown(users, { key: 'Enter' });
    expect(onNodeActivate.mock.calls).toEqual([['users'], ['users']]);
    const canvas = document.querySelector('.w95-diagram__canvas')!;
    drag(canvas, 30, 0); // panning keeps the selection
    expect(onSelect.mock.calls).toEqual([['users']]);
    drag(canvas, 0, 0);
    expect(onSelect.mock.calls).toEqual([['users'], [null]]);
  });
  it('moves with the arrow keys', () => {
    const onNodeMove = vi.fn();
    const { users } = setup({ onNodeMove });
    fireEvent.keyDown(users, { key: 'ArrowRight' });
    fireEvent.keyDown(users, { key: 'ArrowUp', shiftKey: true });
    expect(onNodeMove.mock.calls).toEqual([['users', 10, 0], ['users', 0, -1]]);
  });
  it('pans with the wheel and zooms with Ctrl', () => {
    const onZoomChange = vi.fn();
    const onPanChange = vi.fn();
    setup({ onZoomChange, onPanChange, defaultPan: { x: 0, y: 0 } });
    const root = screen.getByRole('group', { name: 'Diagram' });
    expect(fireEvent.wheel(root, { deltaY: 50 })).toBe(false); // the page does not scroll
    fireEvent.wheel(root, { deltaY: 50 });
    expect(onPanChange).toHaveBeenLastCalledWith({ x: 0, y: 100 });
    expect(onZoomChange).not.toHaveBeenCalled();
    fireEvent.wheel(root, { deltaY: -100, ctrlKey: true });
    expect(onZoomChange.mock.lastCall![0]).toBeCloseTo(1.284, 2);
  });
  it('exports a valid, clean SVG', () => {
    const { ref, users } = setup();
    drag(users, 0, 0);
    const svg = ref.current!.toSvg();
    const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
    expect(doc.querySelector('parsererror')).toBeNull();
    expect(doc.documentElement.namespaceURI).toBe('http://www.w3.org/2000/svg');
    const text = Array.from(doc.querySelectorAll('text'), (t) => t.textContent);
    expect(text).toEqual(expect.arrayContaining(['orders <&">', 'user_id', 'fk_user', '\u221E', '1']));
    expect(svg).not.toMatch(/data-screen-only|tabindex|class=|var\(/);
  });
  it('exports nothing without nodes, and skips edges to unknown tables', () => {
    const { ref } = (() => {
      const ref = createRef<DiagramCanvasHandle>();
      render(<DiagramCanvas ref={ref} nodes={[]} edges={edges} />);
      return { ref };
    })();
    expect(ref.current!.toSvg()).toBe('');
  });
});
