"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.useDismiss = useDismiss;
const react_1 = require("react");
const layers = [];
/**
 * The most recently opened layer that does not contain another open one.
 * The containment check covers nested layers that open in the same commit,
 * where the inner one registers first.
 */
function topLayer() {
    return layers
        .filter((l) => !layers.some((other) => other !== l && !!l.ref.current?.contains(other.ref.current)))
        .pop();
}
/** Closes a popup or modal with Escape (topmost layer only) and/or an outside press. */
function useDismiss({ active, ref, onEscape, onOutside, isInside }) {
    const latest = (0, react_1.useRef)({ onEscape, onOutside, isInside });
    (0, react_1.useEffect)(() => {
        latest.current = { onEscape, onOutside, isInside };
    });
    (0, react_1.useEffect)(() => {
        if (!active)
            return;
        const layer = { ref };
        layers.push(layer);
        const onKeyDown = (e) => {
            // defaultPrevented: something inside (e.g. an autocomplete list) or a layer above already used it
            if (e.key !== 'Escape' || e.defaultPrevented || e.isComposing)
                return;
            if (topLayer() !== layer)
                return;
            e.preventDefault();
            latest.current.onEscape?.();
        };
        const onPointerDown = (e) => {
            const { onOutside: dismiss, isInside: inside } = latest.current;
            if (!dismiss || !(e.target instanceof Element))
                return;
            if (ref.current?.contains(e.target) || inside?.(e.target))
                return;
            dismiss();
        };
        document.addEventListener('keydown', onKeyDown);
        document.addEventListener('pointerdown', onPointerDown, true);
        return () => {
            layers.splice(layers.indexOf(layer), 1);
            document.removeEventListener('keydown', onKeyDown);
            document.removeEventListener('pointerdown', onPointerDown, true);
        };
    }, [active, ref]);
}
