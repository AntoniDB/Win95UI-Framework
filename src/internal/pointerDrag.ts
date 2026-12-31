import type { PointerEvent as ReactPointerEvent } from 'react';

export interface PointerDragHandlers {
  /** distance in px from where the drag started */
  onMove: (dx: number, dy: number, event: PointerEvent) => void;
  /** `moved` is false for a plain click; `cancelled` when the browser took the pointer away */
  onEnd?: (moved: boolean, cancelled: boolean) => void;
}

/** Follows the pointer from a pointerdown until it is released, wherever it goes. */
export function startPointerDrag(e: ReactPointerEvent<Element>, { onMove, onEnd }: PointerDragHandlers): void {
  const target = e.currentTarget;
  const { pointerId, clientX, clientY } = e;
  let moved = false;
  target.setPointerCapture?.(pointerId);

  const move = (event: Event) => {
    const p = event as PointerEvent;
    if (p.pointerId !== pointerId) return;
    const dx = p.clientX - clientX;
    const dy = p.clientY - clientY;
    if (!moved && dx === 0 && dy === 0) return;
    moved = true;
    onMove(dx, dy, p);
  };
  const end = (event: Event) => {
    if ((event as PointerEvent).pointerId !== pointerId) return;
    target.removeEventListener('pointermove', move);
    ENDINGS.forEach((type) => target.removeEventListener(type, end));
    onEnd?.(moved, event.type !== 'pointerup');
  };
  target.addEventListener('pointermove', move);
  ENDINGS.forEach((type) => target.addEventListener(type, end));
}

const ENDINGS = ['pointerup', 'pointercancel', 'lostpointercapture'];
