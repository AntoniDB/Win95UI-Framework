import type { HTMLAttributes } from 'react';
export interface DiagramPoint {
    x: number;
    y: number;
}
export interface DiagramRow {
    id: string;
    label: string;
    type?: string;
    /** primary key */
    pk?: boolean;
    /** foreign key */
    fk?: boolean;
}
export interface DiagramNode {
    id: string;
    /** top left corner */
    x: number;
    y: number;
    title: string;
    rows: DiagramRow[];
}
/** Relationship: many (∞) on the `from` side, the foreign key, and one (1) on the `to` side. */
export interface DiagramEdge {
    id: string;
    from: string;
    fromRow: string;
    to: string;
    toRow: string;
    label?: string;
}
export interface DiagramCanvasProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onSelect' | 'children'> {
    /** keep the objects that do not change: only new ones are drawn again */
    nodes: DiagramNode[];
    edges: DiagramEdge[];
    /** called once, when the node is dropped, and on every arrow key: save the position in `nodes` */
    onNodeMove?: (id: string, x: number, y: number) => void;
    /** double click or Enter */
    onNodeActivate?: (id: string) => void;
    /** Controlled: update it from onSelect. null: none */
    selectedId?: string | null;
    /** null when the background is clicked */
    onSelect?: (id: string | null) => void;
    /** 1 is 100%. Controlled: update it from onZoomChange */
    zoom?: number;
    defaultZoom?: number;
    onZoomChange?: (zoom: number) => void;
    /** diagram point at the centre of the view. Controlled: update it from onPanChange */
    pan?: DiagramPoint;
    /** by default the view starts at the diagram's 0, 0 */
    defaultPan?: DiagramPoint;
    onPanChange?: (pan: DiagramPoint) => void;
    /** overview in the corner while part of the diagram is out of view (default true) */
    minimap?: boolean;
}
export interface DiagramCanvasHandle {
    /** shows the whole diagram, at 100% at most */
    fitView: () => void;
    /** the whole diagram as a standalone SVG document; '' if there are no nodes */
    toSvg: () => string;
}
