/** Pure geometry of DiagramCanvas, in diagram units (px at 100%). */
import type { Measure } from '../../internal/measureText';
import type { DiagramNode, DiagramPoint } from './DiagramCanvas.types';

export const TITLE_HEIGHT = 22;
export const ROW_HEIGHT = 18;
/** window frame around the title and the rows */
export const FRAME = 3;
export const ICON_WIDTH = 20;
const TYPE_GAP = 16;
const MIN_WIDTH = 120;
/** straight stretch between a table and the first turn of a line */
export const STUB = 22;
export const MIN_ZOOM = 0.05;
export const MAX_ZOOM = 4;

export interface Rect extends DiagramPoint {
  width: number;
  height: number;
}

export type { Measure };

export function nodeSize(node: DiagramNode, measure: Measure): { width: number; height: number } {
  let content = measure(node.title, true) + 12;
  for (const row of node.rows) {
    const type = row.type ? measure(row.type) + TYPE_GAP : 0;
    content = Math.max(content, ICON_WIDTH + measure(row.label, row.pk) + type + 8);
  }
  return {
    width: Math.ceil(Math.max(MIN_WIDTH, content + FRAME * 2)),
    height: TITLE_HEIGHT + node.rows.length * ROW_HEIGHT + FRAME * 2,
  };
}

/** Height of the middle of a row; the title's if the row does not exist. */
export function rowCenter(node: DiagramNode, y: number, rowId: string): number {
  const index = node.rows.findIndex((r) => r.id === rowId);
  return index < 0
    ? y + FRAME + TITLE_HEIGHT / 2
    : y + FRAME + TITLE_HEIGHT + index * ROW_HEIGHT + ROW_HEIGHT / 2;
}

export interface Route {
  points: DiagramPoint[];
  /** which way the line leaves each end: 1 right, -1 left */
  fromSide: 1 | -1;
  toSide: 1 | -1;
}

/** Right-angled line between a row of `a` and a row of `b`, leaving by the sides that face each other. */
export function route(a: Rect, ay: number, b: Rect, by: number): Route {
  const aRight = a.x + a.width;
  const bRight = b.x + b.width;
  let fromSide: 1 | -1;
  let toSide: 1 | -1;
  let turn: number;
  if (b.x - aRight >= STUB * 2) {
    [fromSide, toSide, turn] = [1, -1, (aRight + b.x) / 2];
  } else if (a.x - bRight >= STUB * 2) {
    [fromSide, toSide, turn] = [-1, 1, (a.x + bRight) / 2];
  } else if (Math.abs(aRight - bRight) <= Math.abs(a.x - b.x)) {
    // one above the other (or the same table): go around by the side where they are most aligned
    [fromSide, toSide, turn] = [1, 1, Math.max(aRight, bRight) + STUB];
  } else {
    [fromSide, toSide, turn] = [-1, -1, Math.min(a.x, b.x) - STUB];
  }
  return {
    fromSide,
    toSide,
    points: [
      { x: fromSide === 1 ? aRight : a.x, y: ay },
      { x: turn, y: ay },
      { x: turn, y: by },
      { x: toSide === 1 ? bRight : b.x, y: by },
    ],
  };
}

/** Where the label of a line goes: the middle of its longest vertical stretch, or else of the line. */
export function labelPoint(points: DiagramPoint[]): DiagramPoint {
  let best = { length: -1, x: 0, y: 0 };
  for (let i = 1; i < points.length; i++) {
    const [p, q] = [points[i - 1], points[i]];
    const length = p.x === q.x ? Math.abs(p.y - q.y) : 0;
    if (length > best.length) best = { length, x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
  }
  return { x: best.x, y: best.y };
}

export function boundsOf(rects: Rect[], points: DiagramPoint[] = []): Rect | null {
  if (!rects.length && !points.length) return null;
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const r of [...rects, ...points.map((p) => ({ ...p, width: 0, height: 0 }))]) {
    left = Math.min(left, r.x);
    top = Math.min(top, r.y);
    right = Math.max(right, r.x + r.width);
    bottom = Math.max(bottom, r.y + r.height);
  }
  return { x: left, y: top, width: right - left, height: bottom - top };
}

export const clampZoom = (zoom: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));

export interface View {
  zoom: number;
  /** diagram point at the centre of the view */
  pan: DiagramPoint;
}

/** View that shows all of `bounds` in a viewport of the given size. */
export function fit(bounds: Rect, width: number, height: number, margin = 24): View {
  const zoom = Math.min(
    1,
    Math.max(1, width - margin * 2) / Math.max(1, bounds.width),
    Math.max(1, height - margin * 2) / Math.max(1, bounds.height)
  );
  return {
    zoom: clampZoom(zoom),
    pan: { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 },
  };
}

/** Zooms keeping still the point that is dx, dy screen px away from the centre. */
export function zoomAt(view: View, zoom: number, dx: number, dy: number): View {
  const next = clampZoom(zoom);
  return {
    zoom: next,
    pan: {
      x: view.pan.x + dx / view.zoom - dx / next,
      y: view.pan.y + dy / view.zoom - dy / next,
    },
  };
}
