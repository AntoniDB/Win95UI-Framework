import type { PointerEvent as ReactPointerEvent } from 'react';
export interface PointerDragHandlers {
    /** distance in px from where the drag started */
    onMove: (dx: number, dy: number, event: PointerEvent) => void;
    /** `moved` is false for a plain click; `cancelled` when the browser took the pointer away */
    onEnd?: (moved: boolean, cancelled: boolean) => void;
}
/**
 * Follows the pointer from a pointerdown until it is released, wherever it goes.
 * By default the element captures it, so it also gets the click. Without `capture`
 * the element can disappear meanwhile, and clicks go where they always do.
 */
export declare function startPointerDrag(e: ReactPointerEvent<Element>, { onMove, onEnd }: PointerDragHandlers, { capture }?: {
    capture?: boolean | undefined;
}): void;
