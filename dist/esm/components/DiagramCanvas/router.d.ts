import type { Rect, Route } from './geometry.js';
export interface Link {
    id: string;
    a: Rect;
    ay: number;
    b: Rect;
    by: number;
}
export type Router = (links: Link[], tables: Rect[], moving?: boolean) => Route[];
/**
 * Lines for all the relationships. It remembers the ones it had to search: after
 * a change, only the lines of the tables that moved and the ones close to them
 * are searched again. `moving` tells that more changes are about to come.
 */
export declare function createRouter(): Router;
