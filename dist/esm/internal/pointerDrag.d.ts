import type { PointerEvent as ReactPointerEvent } from 'react';
export interface PointerDragHandlers {
    /** distance in px from where the drag started */
    onMove: (dx: number, dy: number, event: PointerEvent) => void;
    /** `moved` is false for a plain click; `cancelled` when the browser took the pointer away */
    onEnd?: (moved: boolean, cancelled: boolean) => void;
}
/** Follows the pointer from a pointerdown until it is released, wherever it goes. */
export declare function startPointerDrag(e: ReactPointerEvent<Element>, { onMove, onEnd }: PointerDragHandlers): void;
