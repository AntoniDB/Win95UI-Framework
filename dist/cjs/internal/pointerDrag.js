"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.startPointerDrag = startPointerDrag;
/** Follows the pointer from a pointerdown until it is released, wherever it goes. */
function startPointerDrag(e, { onMove, onEnd }) {
    const target = e.currentTarget;
    const { pointerId, clientX, clientY } = e;
    let moved = false;
    target.setPointerCapture?.(pointerId);
    const move = (event) => {
        const p = event;
        if (p.pointerId !== pointerId)
            return;
        const dx = p.clientX - clientX;
        const dy = p.clientY - clientY;
        if (!moved && dx === 0 && dy === 0)
            return;
        moved = true;
        onMove(dx, dy, p);
    };
    const end = (event) => {
        if (event.pointerId !== pointerId)
            return;
        target.removeEventListener('pointermove', move);
        ENDINGS.forEach((type) => target.removeEventListener(type, end));
        onEnd?.(moved, event.type !== 'pointerup');
    };
    target.addEventListener('pointermove', move);
    ENDINGS.forEach((type) => target.addEventListener(type, end));
}
const ENDINGS = ['pointerup', 'pointercancel', 'lostpointercapture'];
