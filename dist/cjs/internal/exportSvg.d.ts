interface Box {
    x: number;
    y: number;
    width: number;
    height: number;
}
/** Copies a drawing as a document of its own, without what only makes sense on screen (`data-screen-only`). */
export declare function exportSvg(content: SVGGElement, bounds: Box, background: string, margin?: number): string;
export {};
