import { describe, expect, it } from 'vitest';
import { layoutDiagram } from '../src';
import type { DiagramEdge, DiagramNode } from '../src';
import { nodeSize } from '../src/components/DiagramCanvas/geometry';

const table = (id: string, rows = 3): DiagramNode => ({
  id, x: 0, y: 0, title: id, rows: Array.from({ length: rows }, (_, i) => ({ id: `r${i}`, label: `column_${i}` })),
});
const link = (from: string, to: string): DiagramEdge => ({ id: `${from}-${to}`, from, fromRow: 'r1', to, toRow: 'r0' });
const run = (ids: Array<string | DiagramNode>, pairs: string[]) => {
  const nodes = ids.map((x) => (typeof x === 'string' ? table(x) : x));
  const result = layoutDiagram(nodes, pairs.map((p) => link(...(p.split('>') as [string, string]))));
  const at = Object.fromEntries(result.map((n) => [n.id, n]));
  const boxes = result.map((n) => ({ ...n, ...nodeSize(n, (t) => t.length * 7) }));
  const overlaps = boxes.flatMap((a, i) =>
    boxes.slice(i + 1).filter((b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height)
  );
  return { nodes, result, at, boxes, overlaps };
};

describe('layoutDiagram', () => {
  it('puts tables to the right of the ones they reference', () => {
    const { at, overlaps } = run(['lines', 'orders', 'users', 'products'], ['orders>users', 'lines>orders', 'lines>products']);
    expect(at.users.x).toBeLessThan(at.orders.x);
    expect(at.orders.x).toBeLessThan(at.lines.x);
    // next to its only neighbour, not in the first column
    expect(at.products.x).toBe(at.orders.x);
    expect(overlaps).toEqual([]);
  });
  it('orders each column to avoid crossings', () => {
    const { at } = run(['a', 'b', 'c', 'x', 'y', 'z', 'top'], ['x>c', 'y>b', 'z>a', 'a>top', 'b>top', 'c>top']);
    expect(Math.sign(at.a.y - at.b.y)).toBe(Math.sign(at.z.y - at.y.y));
    expect(Math.sign(at.b.y - at.c.y)).toBe(Math.sign(at.y.y - at.x.y));
  });
  it('accepts cycles, self references, repeated and broken edges', () => {
    const { overlaps, result } = run(['a', 'b', 'c'], ['a>b', 'b>c', 'c>a', 'a>a', 'a>b', 'a>nope']);
    expect(overlaps).toEqual([]);
    expect(result.every((n) => Number.isInteger(n.x) && Number.isInteger(n.y))).toBe(true);
  });
  it('keeps unrelated groups and loose tables apart', () => {
    const { overlaps } = run(['a', 'b', 'c', 'd', 's1', 's2', 's3', table('tall', 40)], ['a>b', 'c>d']);
    expect(overlaps).toEqual([]);
  });
  it('does not make endless columns', () => {
    const many = Array.from({ length: 60 }, (_, i) => `t${i}`);
    for (const pairs of [many.map((t) => `${t}>hub`), []]) {
      const { boxes, overlaps } = run(['hub', ...many], pairs);
      const width = Math.max(...boxes.map((b) => b.x + b.width));
      const height = Math.max(...boxes.map((b) => b.y + b.height));
      expect(width / height).toBeGreaterThan(0.8);
      expect(width / height).toBeLessThan(3.5);
      expect(overlaps).toEqual([]);
    }
  });
  it('is repeatable, does not change the input, and takes an empty diagram', () => {
    const { nodes, result } = run(['a', 'b', 'c'], ['a>b']);
    expect(layoutDiagram(result, [link('a', 'b')])).toEqual(result);
    expect(nodes.every((n) => n.x === 0 && n.y === 0)).toBe(true);
    expect(result[0].rows).toBe(nodes[0].rows);
    expect(layoutDiagram([], [])).toEqual([]);
  });
});
