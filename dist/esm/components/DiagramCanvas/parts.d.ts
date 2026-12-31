import type { KeyboardEvent, PointerEvent } from 'react';
import type { Win95Theme } from '../../theme/index.js';
import type { DiagramNode } from './DiagramCanvas.types.js';
/** Marks what must not reach the exported SVG. */
export declare const SCREEN_ONLY: {
    'data-screen-only': string;
};
export interface NodeHandlers {
    onPointerDown: (e: PointerEvent<SVGGElement>, id: string) => void;
    onDoubleClick: (id: string) => void;
    onKeyDown: (e: KeyboardEvent<SVGGElement>, id: string) => void;
    onFocus: (e: {
        currentTarget: SVGGElement;
    }, id: string) => void;
}
export declare const NodeView: import("react").NamedExoticComponent<{
    node: DiagramNode;
    x: number;
    y: number;
    width: number;
    height: number;
    selected: boolean;
    theme: Win95Theme;
    handlers: NodeHandlers;
}>;
export declare const EdgeView: import("react").NamedExoticComponent<{
    path: string;
    /** anchors of the ∞ and 1 signs */
    fromX: number;
    fromY: number;
    toX: number;
    toY: number;
    labelX: number;
    labelY: number;
    label?: string;
    highlighted: boolean;
    theme: Win95Theme;
}>;
