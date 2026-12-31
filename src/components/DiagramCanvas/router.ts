/**
 * Lines that go around the tables. Most relationships keep the simple line of
 * route(); only the ones that would run into a table look for a way around it,
 * with an A* search over the lines that touch the margins of the tables.
 */
import type { DiagramPoint } from './DiagramCanvas.types';
import { STUB, boundsOf, route } from './geometry';
import type { Rect, Route } from './geometry';

/** how much longer a line can be to save a turn */
const BEND = 100;
/** above 1, the search heads for the target: faster, but the line may be a bit longer */
const GREED = 1.1;
/** while a table moves it has to be done many times per second; and big diagrams have many lines */
const GREED_FAST = 2.5;
const BIG_DIAGRAM = 150;
/** more than this (lines to search by tables) is too much for a moving table: simple lines until it is dropped */
const MOVING_LIMIT = 5000;
/** a searched line this close to a table probably goes around it */
const AROUND = 40;
/** distance between lines that go side by side, and how many places to try at each side */
const LANE = 6;
const LANES = 4;
/** straight stretch that a line keeps next to its tables, for the ∞ and 1 signs */
const SIGN = 16;
/** distance to the tables: a simple line may pass closer than one that looks for its way */
const NEAR = 4;
/** what to try, from comfortable to tables that are almost touching */
const SPACINGS = [
  { stub: STUB, margin: 12 },
  { stub: 12, margin: 5 },
  { stub: 6, margin: NEAR },
];

export interface Link {
  id: string;
  a: Rect;
  ay: number;
  b: Rect;
  by: number;
}

const crosses = (r: Rect, p: DiagramPoint, q: DiagramPoint, margin: number) =>
  Math.max(p.x, q.x) > r.x - margin &&
  Math.min(p.x, q.x) < r.x + r.width + margin &&
  Math.max(p.y, q.y) > r.y - margin &&
  Math.min(p.y, q.y) < r.y + r.height + margin;

function isClear(points: DiagramPoint[], link: Link, tables: Rect[], margin: number): boolean {
  const box = boundsOf([], points)!;
  const [corner, opposite] = [box, { x: box.x + box.width, y: box.y + box.height }];
  for (const table of tables) {
    if (!crosses(table, corner, opposite, margin)) continue; // most of them are far away
    // its own tables can be touched, but not crossed
    const distance = table === link.a || table === link.b ? 0 : margin;
    for (let i = 1; i < points.length; i++) {
      if (crosses(table, points[i - 1], points[i], distance)) return false;
    }
  }
  return true;
}

/* ---------- grid ---------- */

/** first position of the sorted list that is not below the value */
function lowerBound(list: number[], value: number): number {
  let [low, high] = [0, list.length];
  while (low < high) {
    const mid = (low + high) >> 1;
    if (list[mid] < value) low = mid + 1;
    else high = mid;
  }
  return low;
}

/** Slot of a coordinate: odd slots are the lines of the grid, even ones the gaps around them. */
function slotOf(lines: number[], value: number): number {
  const i = lowerBound(lines, value);
  return lines[i] === value ? i * 2 + 1 : i * 2;
}

interface Grid {
  xs: number[];
  ys: number[];
  width: number;
  /** by slots: inside the margin of a table */
  blocked: Uint8Array;
}

function createGrid(tables: Rect[], margin: number): Grid {
  const sorted = (values: number[]) => [...new Set(values)].sort((p, q) => p - q);
  const xs = sorted(tables.flatMap((t) => [t.x - margin, t.x + t.width + margin]));
  const ys = sorted(tables.flatMap((t) => [t.y - margin, t.y + t.height + margin]));
  const width = xs.length * 2 + 1;
  const blocked = new Uint8Array(width * (ys.length * 2 + 1));
  for (const t of tables) {
    const left = slotOf(xs, t.x - margin) + 1;
    const right = slotOf(xs, t.x + t.width + margin);
    const bottom = slotOf(ys, t.y + t.height + margin);
    for (let y = slotOf(ys, t.y - margin) + 1; y < bottom; y++) blocked.fill(1, y * width + left, y * width + right);
  }
  return { xs, ys, width, blocked };
}

/** The lines of the grid plus those of one relationship, each with its slot and that of the gap after it. */
function withLines(lines: number[], extra: number[]) {
  const values = [...lines];
  for (const value of extra) {
    const i = lowerBound(values, value);
    if (values[i] !== value) values.splice(i, 0, value);
  }
  const slots = values.map((value) => slotOf(lines, value));
  return { values, slots, gaps: slots.map((slot) => slot + (slot % 2)) };
}

/* ---------- search ---------- */

/** Binary heap of states by priority. */
class Queue {
  private states: number[] = [];
  private priorities: number[] = [];

  get size() {
    return this.states.length;
  }

  push(state: number, priority: number) {
    let i = this.states.length;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.priorities[parent] <= priority) break;
      this.states[i] = this.states[parent];
      this.priorities[i] = this.priorities[parent];
      i = parent;
    }
    this.states[i] = state;
    this.priorities[i] = priority;
  }

  pop(): number {
    const first = this.states[0];
    const state = this.states.pop()!;
    const priority = this.priorities.pop()!;
    const size = this.states.length;
    if (size) {
      let i = 0;
      for (;;) {
        let child = i * 2 + 1;
        if (child >= size) break;
        if (child + 1 < size && this.priorities[child + 1] < this.priorities[child]) child++;
        if (this.priorities[child] >= priority) break;
        this.states[i] = this.states[child];
        this.priorities[i] = this.priorities[child];
        i = child;
      }
      this.states[i] = state;
      this.priorities[i] = priority;
    }
    return first;
  }
}

/** Working memory of the search, kept between calls: `seen` tells which values are from the current one. */
const memory = {
  run: 0,
  cost: new Float64Array(0),
  from: new Int32Array(0),
  seen: new Int32Array(0),
  done: new Int32Array(0),
};

function prepareMemory(states: number) {
  if (memory.cost.length < states) {
    memory.cost = new Float64Array(states);
    memory.from = new Int32Array(states);
    memory.seen = new Int32Array(states);
    memory.done = new Int32Array(states);
    memory.run = 0;
  }
  memory.run++;
  return memory;
}

interface End {
  side: 1 | -1;
  /** position in the lines of the search */
  i: number;
  j: number;
}

/** Shortest line with few turns, or null if there is no way. */
function search(link: Link, grid: Grid, stub: number, greed: number): Route | null {
  const outs = (r: Rect) => [r.x + r.width + stub, r.x - stub];
  const x = withLines(grid.xs, [...outs(link.a), ...outs(link.b)]);
  const y = withLines(grid.ys, [link.ay, link.by]);
  const columns = x.values.length;
  const isBlocked = (slotX: number, slotY: number) => grid.blocked[slotY * grid.width + slotX] === 1;

  const ends = (r: Rect, at: number): End[] =>
    outs(r)
      .map((value, k): End => ({ side: k === 0 ? 1 : -1, i: x.values.indexOf(value), j: y.values.indexOf(at) }))
      .filter(({ i, j }) => !isBlocked(x.slots[i], y.slots[j]));
  const starts = ends(link.a, link.ay);
  const goals = ends(link.b, link.by);
  if (!starts.length || !goals.length) return null;

  // a state is a point and how the line got there: even, horizontally; odd, vertically
  const { run, cost, from, seen, done } = prepareMemory(columns * y.values.length * 2);
  const queue = new Queue();
  const relax = (i: number, j: number, vertical: 0 | 1, value: number, previous: number) => {
    const state = (j * columns + i) * 2 + vertical;
    if (seen[state] === run && value >= cost[state]) return;
    seen[state] = run;
    cost[state] = value;
    from[state] = previous;
    let rest = Infinity;
    for (const goal of goals) {
      const dy = Math.abs(y.values[goal.j] - y.values[j]);
      const turns = vertical ? 1 : dy ? 2 : 0;
      rest = Math.min(rest, Math.abs(x.values[goal.i] - x.values[i]) + dy + turns * BEND);
    }
    queue.push(state, value + rest * greed);
  };
  for (const { i, j } of starts) relax(i, j, 0, 0, -1);

  while (queue.size) {
    const state = queue.pop();
    if (done[state] === run) continue;
    done[state] = run;
    const vertical = (state & 1) as 0 | 1;
    const i = (state >> 1) % columns;
    const j = Math.floor((state >> 1) / columns);
    const value = cost[state];
    const goal = goals.find((g) => g.i === i && g.j === j);
    if (goal) {
      if (!vertical) return build(state, goal);
      relax(i, j, 0, value + BEND, state); // turns to enter the table
    }
    const turnX = value + (vertical ? BEND : 0);
    const turnY = value + (vertical ? 0 : BEND);
    if (i + 1 < columns && !isBlocked(x.gaps[i], y.slots[j])) relax(i + 1, j, 0, turnX + x.values[i + 1] - x.values[i], state);
    if (i > 0 && !isBlocked(x.gaps[i - 1], y.slots[j])) relax(i - 1, j, 0, turnX + x.values[i] - x.values[i - 1], state);
    if (j + 1 < y.values.length && !isBlocked(x.slots[i], y.gaps[j])) relax(i, j + 1, 1, turnY + y.values[j + 1] - y.values[j], state);
    if (j > 0 && !isBlocked(x.slots[i], y.gaps[j - 1])) relax(i, j - 1, 1, turnY + y.values[j] - y.values[j - 1], state);
  }
  return null;

  function build(last: number, goal: End): Route {
    const points: DiagramPoint[] = [{ x: goal.side === 1 ? link.b.x + link.b.width : link.b.x, y: link.by }];
    let first = last;
    for (let state = last; state >= 0; state = from[state]) {
      points.push({ x: x.values[(state >> 1) % columns], y: y.values[Math.floor((state >> 1) / columns)] });
      first = state;
    }
    const start = starts.find((s) => s.j * columns + s.i === first >> 1)!;
    points.push({ x: start.side === 1 ? link.a.x + link.a.width : link.a.x, y: link.ay });
    return { points: corners(points.reverse()), fromSide: start.side, toSide: goal.side };
  }
}

/** Only the points where the line turns. */
function corners(points: DiagramPoint[]): DiagramPoint[] {
  const kept: DiagramPoint[] = [];
  for (const p of points) {
    const [before, last] = [kept[kept.length - 2], kept[kept.length - 1]];
    if (last && last.x === p.x && last.y === p.y) continue;
    if (before && ((before.x === last.x && last.x === p.x) || (before.y === last.y && last.y === p.y))) kept.pop();
    kept.push(p);
  }
  return kept;
}

/* ---------- lanes ---------- */

interface Stretch {
  at: number;
  low: number;
  high: number;
  net: string;
}

/** Stretches in one direction, to find the ones close to a position. */
class Lanes {
  private byPlace = new Map<number, Stretch[]>();

  add(stretch: Stretch) {
    const place = Math.floor(stretch.at / LANE);
    const list = this.byPlace.get(place);
    if (list) list.push(stretch);
    else this.byPlace.set(place, [stretch]);
  }

  isFree({ at, low, high, net }: Stretch): boolean {
    const place = Math.floor(at / LANE);
    for (let i = place - 1; i <= place + 1; i++) {
      for (const other of this.byPlace.get(i) ?? []) {
        if (other.net !== net && Math.abs(other.at - at) < LANE && other.low < high && other.high > low) return false;
      }
    }
    return true;
  }
}

/**
 * Moves apart the lines that would be drawn one over another. The ones that go
 * to the same row can share their way: they are read as one line with branches.
 */
function separate(routes: Route[], links: Link[], tables: Rect[]): Route[] {
  const vertical = new Lanes();
  const horizontal = new Lanes();
  const stretch = (p: DiagramPoint, q: DiagramPoint, net: string): [Lanes, Stretch] =>
    p.x === q.x
      ? [vertical, { at: p.x, low: Math.min(p.y, q.y), high: Math.max(p.y, q.y), net }]
      : [horizontal, { at: p.y, low: Math.min(p.x, q.x), high: Math.max(p.x, q.x), net }];
  const nets = links.map(({ b, by }) => `${b.x} ${b.y} ${by}`);

  // the ends are tied to their rows: the rest has to avoid them
  routes.forEach(({ points }, k) => {
    for (const i of [1, points.length - 1]) {
      const [lanes, s] = stretch(points[i - 1], points[i], nets[k]);
      lanes.add(s);
    }
  });

  return routes.map((original, k) => {
    const points = [...original.points];
    const last = points.length - 1;
    for (let i = 1; i < last - 1; i++) {
      const [p, q] = [points[i], points[i + 1]];
      const [before, after] = [points[i - 1], points[i + 2]];
      const isVertical = p.x === q.x;
      const axis = isVertical ? 'x' : 'y';
      /** the neighbouring stretches must keep their direction, and room for the signs */
      const keeps = (from: number, old: number, next: number, isEnd: boolean) =>
        Math.sign(next - from) === Math.sign(old - from) && Math.abs(next - from) >= (isEnd ? SIGN : 1);

      for (let n = 0; n <= LANES * 2; n++) {
        const offset = Math.ceil(n / 2) * (n % 2 ? LANE : -LANE);
        const at = p[axis] + offset;
        const [p2, q2] = [{ ...p, [axis]: at }, { ...q, [axis]: at }];
        const [lanes, s] = stretch(p2, q2, nets[k]);
        if (!lanes.isFree(s)) continue;
        const fits =
          n === 0 ||
          (keeps(before[axis], p[axis], at, i === 1) &&
            keeps(after[axis], q[axis], at, i + 2 === last) &&
            isClear([before, p2, q2, after], links[k], tables, NEAR));
        if (!fits) continue;
        points[i] = p2;
        points[i + 1] = q2;
        break;
      }
      const [lanes, s] = stretch(points[i], points[i + 1], nets[k]);
      lanes.add(s);
    }
    return { ...original, points };
  });
}

/* ---------- router ---------- */

export type Router = (links: Link[], tables: Rect[], moving?: boolean) => Route[];

interface Found {
  link: Link;
  route: Route;
  /** search it again once nothing moves: it was done in a hurry, or what it went around has moved */
  stale: boolean;
}

const sameRect = (a: Rect, b: Rect) => a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;
const sameLink = (a: Link, b: Link) => a.ay === b.ay && a.by === b.by && sameRect(a.a, b.a) && sameRect(a.b, b.b);

/**
 * Lines for all the relationships. It remembers the ones it had to search: after
 * a change, only the lines of the tables that moved and the ones close to them
 * are searched again. `moving` tells that more changes are about to come.
 */
export function createRouter(): Router {
  let known: Rect[] = [];
  let grids: Grid[] = [];
  let found = new Map<string, Found>();

  return (links, tables, moving = false) => {
    // where there was a table that is no longer there, and where there is one now
    let left: Rect[] = [];
    let arrived: Rect[] = [];
    if (tables.length !== known.length || tables.some((t, i) => !sameRect(t, known[i]))) {
      const key = (t: Rect) => `${t.x} ${t.y} ${t.width} ${t.height}`;
      const [before, now] = [new Set(known.map(key)), new Set(tables.map(key))];
      left = known.filter((t) => !now.has(key(t)));
      arrived = tables.filter((t) => !before.has(key(t)));
      known = tables;
      grids = [];
    }

    const greed = moving || tables.length > BIG_DIAGRAM ? GREED_FAST : GREED;
    const next = new Map<string, Found>();
    const pending: number[] = [];
    const routes = links.map((link, k) => {
      const simple = route(link.a, link.ay, link.b, link.by);
      if (isClear(simple.points, link, tables, NEAR)) return simple;

      const old = found.get(link.id);
      if (old && sameLink(old.link, link)) {
        const stale = old.stale || !isClear(old.route.points, link, left, AROUND);
        if ((moving || !stale) && isClear(old.route.points, link, arrived, NEAR)) {
          next.set(link.id, { link, route: old.route, stale });
          return old.route;
        }
      }
      pending.push(k);
      return simple;
    });

    if (!moving || pending.length * tables.length <= MOVING_LIMIT) {
      for (const k of pending) {
        const link = links[k];
        let best: Route | null = null;
        SPACINGS.forEach(({ stub, margin }, i) => {
          best ??= search(link, (grids[i] ??= createGrid(tables, margin)), stub, greed);
        });
        routes[k] = best ?? routes[k]; // with tables on top of each other there may be no way around
        next.set(link.id, { link, route: routes[k], stale: moving });
      }
    }
    found = next;
    return separate(routes, links, tables);
  };
}
