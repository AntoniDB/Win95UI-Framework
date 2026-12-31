/** Pure geometry of DiagramCanvas, in diagram units (px at 100%). */
import type { Measure } from '../../internal/measureText.js';
import type { DiagramNode, DiagramPoint } from './DiagramCanvas.types.js';
export declare const TITLE_HEIGHT = 22;
export declare const ROW_HEIGHT = 18;
/** window frame around the title and the rows */
export declare const FRAME = 3;
export declare const ICON_WIDTH = 20;
/** straight stretch between a table and the first turn of a line */
export declare const STUB = 22;
export declare const MIN_ZOOM = 0.05;
export declare const MAX_ZOOM = 4;
export interface Rect extends DiagramPoint {
    width: number;
    height: number;
}
export type { Measure };
export declare function nodeSize(node: DiagramNode, measure: Measure): {
    width: number;
    height: number;
};
/** Height of the middle of a row; the title's if the row does not exist. */
export declare function rowCenter(node: DiagramNode, y: number, rowId: string): number;
export interface Route {
    points: DiagramPoint[];
    /** which way the line leaves each end: 1 right, -1 left */
    fromSide: 1 | -1;
    toSide: 1 | -1;
}
/** Right-angled line between a row of `a` and a row of `b`, leaving by the sides that face each other. */
export declare function route(a: Rect, ay: number, b: Rect, by: number): Route;
/** Where the label of a line goes: the middle of its longest vertical stretch, or else of the line. */
export declare function labelPoint(points: DiagramPoint[]): DiagramPoint;
export declare function boundsOf(rects: Rect[], points?: DiagramPoint[]): Rect | null;
export declare const clampZoom: (zoom: number) => number;
export interface View {
    zoom: number;
    /** diagram point at the centre of the view */
    pan: DiagramPoint;
}
/** View that shows all of `bounds` in a viewport of the given size. */
export declare function fit(bounds: Rect, width: number, height: number, margin?: number): View;
/** Zooms keeping still the point that is dx, dy screen px away from the centre. */
export declare function zoomAt(view: View, zoom: number, dx: number, dy: number): View;
