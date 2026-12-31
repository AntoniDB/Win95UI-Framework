"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.useAnchor = useAnchor;
const react_1 = require("react");
const useIsoLayoutEffect_1 = require("./useIsoLayoutEffect");
const MARGIN = 4;
/**
 * Position of a popup under an element, or over it if there is more room, and
 * as wide as it. It follows the element when something scrolls or changes size.
 */
function useAnchor(active, anchor, maxHeight) {
    const [style, setStyle] = (0, react_1.useState)({});
    (0, useIsoLayoutEffect_1.useIsoLayoutEffect)(() => {
        const element = anchor.current;
        if (!active || !element)
            return;
        const update = () => {
            const box = element.getBoundingClientRect();
            const below = window.innerHeight - box.bottom - MARGIN;
            const above = box.top - MARGIN;
            const isUp = below < maxHeight && above > below;
            const next = {
                left: box.left,
                width: box.width,
                maxHeight: Math.max(0, Math.min(maxHeight, isUp ? above : below)),
                ...(isUp ? { bottom: window.innerHeight - box.top } : { top: box.bottom }),
            };
            setStyle((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
        };
        update();
        window.addEventListener('scroll', update, true);
        window.addEventListener('resize', update);
        const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
        observer?.observe(element);
        return () => {
            window.removeEventListener('scroll', update, true);
            window.removeEventListener('resize', update);
            observer?.disconnect();
        };
    }, [active, anchor, maxHeight]);
    return style;
}
