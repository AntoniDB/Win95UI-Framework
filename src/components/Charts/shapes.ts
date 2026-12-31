/** Outlines, as the `d` of a <path>: one per series is much faster than an element per value. */

/**
 * Tones of the 16 color palette, some a little lighter. In this order two
 * neighbours can be told apart with color blindness, and also the first and any other.
 */
export const chartColors: readonly string[] = [
  '#0000FF', '#FF0000', '#009696', '#880088', '#008000', '#FF00FF', '#808000', '#1084D0',
];

export interface Point {
  x: number;
  y: number;
}

export interface Box extends Point {
  width: number;
  height: number;
}

const n = (value: number) => Math.round(value * 100) / 100;

export const boxPath = ({ x, y, width, height }: Box) => `M${n(x)} ${n(y)}h${n(width)}v${n(height)}h${n(-width)}z`;

const polygon = (points: number[][]) => (x: number, y: number, r: number) =>
  `M${points.map(([dx, dy]) => `${n(x + dx * r)} ${n(y + dy * r)}`).join('L')}z`;

const MARKS: ((x: number, y: number, r: number) => string)[] = [
  (x, y, r) => `M${n(x - r)} ${n(y)}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0z`,
  polygon([[-0.9, -0.9], [0.9, -0.9], [0.9, 0.9], [-0.9, 0.9]]),
  polygon([[0, -1.2], [1.15, 0.9], [-1.15, 0.9]]),
  polygon([[0, -1.3], [1.3, 0], [0, 1.3], [-1.3, 0]]),
  polygon([[0, 1.2], [1.15, -0.9], [-1.15, -0.9]]),
  polygon([
    [-0.4, -1.2], [0.4, -1.2], [0.4, -0.4], [1.2, -0.4], [1.2, 0.4], [0.4, 0.4],
    [0.4, 1.2], [-0.4, 1.2], [-0.4, 0.4], [-1.2, 0.4], [-1.2, -0.4], [-0.4, -0.4],
  ]),
];

/** Mark of a series: with its shape, it can be told apart without its color. */
export const markPath = (series: number, x: number, y: number, r: number) => MARKS[series % MARKS.length](x, y, r);

export const linePath = (points: readonly Point[]) => (points.length ? `M${points.map((p) => `${n(p.x)} ${n(p.y)}`).join('L')}` : '');

/**
 * With several points per pixel, leaves the first, the lowest, the highest and
 * the last of each one: it looks the same and no peak is lost.
 */
export function thin<P extends Point>(points: readonly P[]): readonly P[] {
  const last = points.length - 1;
  if (last < 4 || last / Math.max(1, points[last].x - points[0].x) < 4) return points;
  const result: P[] = [];
  for (let from = 0; from <= last; ) {
    const pixel = Math.floor(points[from].x);
    let to = from;
    let low = from;
    let high = from;
    while (to < last && Math.floor(points[to + 1].x) === pixel) {
      to++;
      if (points[to].y < points[low].y) low = to;
      if (points[to].y > points[high].y) high = to;
    }
    for (const i of [...new Set([from, Math.min(low, high), Math.max(low, high), to])]) result.push(points[i]);
    from = to + 1;
  }
  return result;
}

export interface Ellipse extends Point {
  rx: number;
  ry: number;
}

const on = ({ x, y, rx, ry }: Ellipse, angle: number, scale = 1) =>
  `${n(x + rx * scale * Math.cos(angle))} ${n(y + ry * scale * Math.sin(angle))}`;

const arc = (e: Ellipse, from: number, to: number, scale = 1) =>
  `A${n(e.rx * scale)} ${n(e.ry * scale)} 0 ${Math.abs(to - from) > Math.PI ? 1 : 0} ${to > from ? 1 : 0} ${on(e, to, scale)}`;

/** Slice between two angles, in radians and clockwise. `hole`: size of the center, 0 to 1 */
export function slicePath(e: Ellipse, from: number, to: number, hole = 0): string {
  if (to - from > Math.PI * 2 - 1e-6) {
    // an arc cannot end where it starts
    const ring = (scale: number, by: number) =>
      `M${on(e, from, scale)}${arc(e, from, from + by, scale)}${arc(e, from + by, from + by * 2, scale)}z`;
    return ring(1, Math.PI) + (hole ? ring(hole, -Math.PI) : '');
  }
  if (!hole) return `M${n(e.x)} ${n(e.y)}L${on(e, from)}${arc(e, from, to)}z`;
  return `M${on(e, from)}${arc(e, from, to)}L${on(e, to, hole)}${arc(e, to, from, hole)}z`;
}

/** Side of a slice that is seen from the front, or '' */
export function wallPath(e: Ellipse, from: number, to: number, depth: number): string {
  const a = Math.max(from, 0);
  const b = Math.min(to, Math.PI);
  if (b <= a) return '';
  const low = { ...e, y: e.y + depth };
  return `M${on(e, a)}${arc(e, a, b)}L${on(low, b)}${arc(low, b, a)}z`;
}
