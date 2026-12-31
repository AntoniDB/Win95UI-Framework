import type { Win95Theme } from '../../theme/index.js';
import type { DiagramEdge, DiagramNode } from './DiagramCanvas.types.js';
export interface LayoutDiagramOptions {
    /** theme of the diagram, if it is not the default one: its font decides the size of the tables */
    theme?: Win95Theme;
}
/**
 * Copies of the nodes, placed so that they do not overlap: referenced tables on
 * the left, the ones that reference them on the right, and tables without
 * relationships apart. The same input always gives the same result.
 */
export declare function layoutDiagram(nodes: DiagramNode[], edges: DiagramEdge[], { theme }?: LayoutDiagramOptions): DiagramNode[];
