"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getFocusable = getFocusable;
exports.useModalFocus = useModalFocus;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const GUARD = 'data-w95-focus-guard';
const FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex], [contenteditable="true"]';
function getFocusable(root) {
    if (!root)
        return [];
    return Array.from(root.querySelectorAll(FOCUSABLE)).filter((el) => {
        if (el.matches(':disabled') || el.hasAttribute(GUARD))
            return false;
        if (el.tabIndex < 0 && el.getAttribute('contenteditable') !== 'true')
            return false;
        if (el.closest('[hidden], [inert]'))
            return false;
        return typeof el.checkVisibility !== 'function' || el.checkVisibility({ visibilityProperty: true });
    });
}
/**
 * Focus handling for modals: moves focus inside on open, keeps Tab cycling
 * inside and gives focus back on close. Render `startGuard` right before and
 * `endGuard` right after the element in `ref`.
 */
function useModalFocus(open, ref, getInitial) {
    const wasOpen = (0, react_1.useRef)(false);
    const opener = (0, react_1.useRef)(null);
    const initial = (0, react_1.useRef)(getInitial);
    // Read while rendering: by the time effects run, a child's autoFocus has already moved focus.
    if (open && !wasOpen.current && typeof document !== 'undefined')
        opener.current = document.activeElement;
    (0, react_1.useEffect)(() => {
        initial.current = getInitial;
    });
    (0, react_1.useEffect)(() => {
        if (!open)
            return;
        wasOpen.current = true;
        const root = ref.current;
        if (root && !root.contains(document.activeElement))
            (initial.current() ?? root).focus();
        return () => {
            wasOpen.current = false;
            // Deferred so StrictMode's effect re-run does not bounce focus out and back in.
            queueMicrotask(() => {
                if (wasOpen.current)
                    return;
                const active = document.activeElement;
                const focusLost = !active || active === document.body || !!root?.contains(active);
                if (focusLost && opener.current instanceof HTMLElement && opener.current.isConnected)
                    opener.current.focus();
            });
        };
    }, [open, ref]);
    const focusEdge = (edge) => {
        const items = getFocusable(ref.current);
        (items[edge === 'first' ? 0 : items.length - 1] ?? ref.current)?.focus();
    };
    const guard = { [GUARD]: '', tabIndex: 0, style: { outline: 'none' } };
    return {
        startGuard: (0, jsx_runtime_1.jsx)("span", { ...guard, onFocus: () => focusEdge('last') }),
        endGuard: (0, jsx_runtime_1.jsx)("span", { ...guard, onFocus: () => focusEdge('first') }),
    };
}
