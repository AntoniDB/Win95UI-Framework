"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ContextMenu = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const react_dom_1 = require("react-dom");
const Menu_1 = require("../Menu");
const utils_1 = require("../../utils");
const PortalContext_1 = require("../../internal/PortalContext");
const useDismiss_1 = require("../../internal/useDismiss");
const useIsoLayoutEffect_1 = require("../../internal/useIsoLayoutEffect");
const useMergedRef_1 = require("../../internal/useMergedRef");
const useModalFocus_1 = require("../../internal/useModalFocus");
const ContextMenu_styles_1 = require("./ContextMenu.styles");
/** Start of a menu of the given size next to `at`: after it, before it if it does not fit, or against the edge. */
function place(at, size, screen) {
    if (at + size <= screen)
        return Math.max(0, at);
    return Math.max(0, at - size >= 0 ? Math.min(at, screen) - size : screen - size);
}
exports.ContextMenu = (0, react_1.forwardRef)(function ContextMenu({ open, x, y, items, onSelect, onClose, className, style, ...rest }, ref) {
    const themeRoot = (0, react_1.useContext)(PortalContext_1.PortalContext);
    const host = themeRoot === undefined && typeof document !== 'undefined' ? document.body : themeRoot;
    const visible = open && !!host;
    const rootRef = (0, react_1.useRef)(null);
    const menuRef = (0, react_1.useRef)(null);
    const setRoot = (0, useMergedRef_1.useMergedRef)(ref, rootRef);
    const [box, setBox] = (0, react_1.useState)({ left: x, top: y, tall: false });
    (0, useModalFocus_1.useModalFocus)(visible, rootRef, () => menuRef.current);
    (0, useDismiss_1.useDismiss)({ active: visible, ref: rootRef, onEscape: onClose, onOutside: onClose });
    // before painting, so the menu never shows in the wrong place
    (0, useIsoLayoutEffect_1.useIsoLayoutEffect)(() => {
        const menu = menuRef.current;
        if (!visible || !menu)
            return;
        const { width, height } = menu.getBoundingClientRect();
        setBox({
            left: place(x, width, window.innerWidth),
            top: place(y, height, window.innerHeight),
            tall: height > window.innerHeight,
        });
    }, [visible, x, y, items]);
    const latestClose = (0, react_1.useRef)(onClose);
    (0, react_1.useEffect)(() => {
        latestClose.current = onClose;
    });
    (0, react_1.useEffect)(() => {
        if (!visible)
            return;
        const close = () => latestClose.current?.();
        window.addEventListener('resize', close);
        return () => window.removeEventListener('resize', close);
    }, [visible]);
    if (!visible || !host)
        return null;
    const menu = ((0, jsx_runtime_1.jsx)("div", { ref: setRoot, className: (0, utils_1.cx)(ContextMenu_styles_1.contextMenuClasses.root, box.tall && ContextMenu_styles_1.contextMenuClasses.tall, className), style: { left: box.left, top: box.top, ...style }, onContextMenu: (e) => e.preventDefault(), onKeyDown: (e) => {
            if (e.key !== 'Tab')
                return;
            e.preventDefault();
            onClose?.();
        }, ...rest, children: (0, jsx_runtime_1.jsx)(Menu_1.Menu, { ref: menuRef, tabIndex: -1, items: items, onSelect: (id) => {
                onSelect?.(id);
                onClose?.();
            } }) }));
    return (0, react_dom_1.createPortal)(themeRoot === undefined ? (0, jsx_runtime_1.jsx)("div", { className: "w95-root", children: menu }) : menu, host);
});
