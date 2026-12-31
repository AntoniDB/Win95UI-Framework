import { describe, expect, it } from 'vitest';
import { labelPoint } from '../src/components/DiagramCanvas/geometry';
import type { Rect, Route } from '../src/components/DiagramCanvas/geometry';
import { createRouter } from '../src/components/DiagramCanvas/router';
import type { Link } from '../src/components/DiagramCanvas/router';

const box = (x: number, y: number, width = 120, height = 100): Rect => ({ x, y, width, height });
const link = (id: string, a: Rect, b: Rect, ay = a.y + 50, by = b.y + 50): Link => ({ id, a, ay, b, by });

/** tables that a line runs into */
const hits = ({ points }: Route, tables: Rect[]) =>
  tables.filter((t) =>
    points.some((q, i) => {
      const p = points[i - 1];
      return (
        p && Math.max(p.x, q.x) > t.x && Math.min(p.x, q.x) < t.x + t.width && Math.max(p.y, q.y) > t.y && Math.min(p.y, q.y) < t.y + t.height
      );
    })
  );
const isOrthogonal = ({ points }: Route) =>
  points.every((q, i) => !i || (q.x === points[i - 1].x) !== (q.y === points[i - 1].y));

describe('router', () => {
  const a = box(0, 0);
  const b = box(600, 0);

  it('keeps the simple line when nothing is in the way', () => {
    const [r] = createRouter()([link('l', a, b)], [a, b, box(300, 300)]);
    expect(r.points).toHaveLength(4);
  });

  it('goes around a table, leaving and arriving by the sides', () => {
    const wall = box(300, -20, 120, 200);
    const [r] = createRouter()([link('l', a, b)], [a, b, wall]);
    expect(hits(r, [a, b, wall])).toEqual([]);
    expect(isOrthogonal(r)).toBe(true);
    expect(r.points[0]).toEqual({ x: 120, y: 50 });
    expect(r.points[r.points.length - 1]).toEqual({ x: 600, y: 50 });
    expect([r.fromSide, r.toSide]).toEqual([1, -1]);
    // over the top, which is closer
    expect(Math.min(...r.points.map((p) => p.y))).toBe(-32);
  });

  it('finds the way through a maze of tables, however close', () => {
    for (const gap of [60, 30, 14]) {
      const tables = Array.from({ length: 49 }, (_, i) => box((i % 7) * (120 + gap), Math.floor(i / 7) * (100 + gap)));
      const links = [link('1', tables[0], tables[48]), link('2', tables[6], tables[42]), link('3', tables[24], tables[24], 480, 500)];
      const routes = createRouter()(links, tables);
      routes.forEach((r) => {
        expect(hits(r, tables)).toEqual([]);
        expect(isOrthogonal(r)).toBe(true);
      });
    }
  });

  it('falls back to the simple line when a table is covered by others', () => {
    const cover = box(-60, -60, 300, 300);
    const [r] = createRouter()([link('l', a, b)], [a, b, cover]);
    expect(r.points).toHaveLength(4);
  });

  it('separates lines of different relationships, and joins the ones to the same row', () => {
    const c = box(0, 200);
    const d = box(600, 200);
    const turn = (r: Route) => r.points[1].x;
    const router = createRouter();
    // both turn half way, where one overlaps the other
    const [r1, r2] = router([link('1', a, d), link('2', c, b)], [a, b, c, d]);
    expect(Math.abs(turn(r1) - turn(r2))).toBeGreaterThanOrEqual(6);
    const [s1, s2] = router([link('1', a, d), link('2', c, d)], [a, b, c, d]);
    expect(turn(s1)).toBe(turn(s2));
  });

  it('after moving a table, gives the way back when it is no longer in the middle', () => {
    const router = createRouter();
    const line = [link('l', a, b)];
    const side = box(290, 180);
    const wall = (y: number) => [a, b, box(300, y, 120, 200), side];
    const around = router(line, wall(-20))[0];
    expect(around.points.length).toBeGreaterThan(4);
    // while it moves, a line that still works stays
    expect(router(line, wall(-15), true)[0].points).toEqual(around.points);
    expect(router(line, wall(-60), true)[0].points).not.toEqual(around.points);
    expect(router(line, wall(-60))[0]).toEqual(createRouter()(line, wall(-60))[0]);
    expect(router(line, wall(-500))[0].points).toHaveLength(4);
  });

  it('puts the label on the longest vertical stretch', () => {
    const at = (...p: number[][]) => labelPoint(p.map(([x, y]) => ({ x, y })));
    expect(at([0, 0], [50, 0], [50, 40], [100, 40])).toEqual({ x: 50, y: 20 });
    expect(at([0, 0], [10, 0], [10, 5], [80, 5], [80, 95], [90, 95])).toEqual({ x: 80, y: 50 });
  });
});
