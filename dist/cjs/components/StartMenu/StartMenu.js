"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StartMenu = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const Menu_1 = require("../Menu");
const utils_1 = require("../../utils");
const useDismiss_1 = require("../../internal/useDismiss");
const useMergedRef_1 = require("../../internal/useMergedRef");
const Taskbar_styles_1 = require("../Taskbar/Taskbar.styles");
const StartMenu_styles_1 = require("./StartMenu.styles");
exports.StartMenu = (0, react_1.forwardRef)(function StartMenu({ open, items, onSelect, onClose, brand = 'Windows 95', anchorRef, className, ...rest }, ref) {
    const rootRef = (0, react_1.useRef)(null);
    const setRoot = (0, useMergedRef_1.useMergedRef)(ref, rootRef);
    (0, useDismiss_1.useDismiss)({
        active: open,
        ref: rootRef,
        onEscape: onClose,
        onOutside: onClose,
        // the button that toggles the menu closes it by itself; closing here too would make its click reopen it
        isInside: (target) => !!target.closest(`.${Taskbar_styles_1.taskbarClasses.start}`) || !!anchorRef?.current?.contains(target),
    });
    if (!open)
        return null;
    return ((0, jsx_runtime_1.jsxs)("div", { ref: setRoot, className: (0, utils_1.cx)(StartMenu_styles_1.startMenuClasses.root, className), role: "menu", "aria-label": "Start menu", ...rest, children: [(0, jsx_runtime_1.jsx)("span", { className: StartMenu_styles_1.startMenuClasses.band, "aria-hidden": "true", children: brand }), (0, jsx_runtime_1.jsx)(Menu_1.Menu, { className: StartMenu_styles_1.startMenuClasses.menu, items: items, onSelect: (id) => {
                    onSelect?.(id);
                    onClose?.();
                } })] }));
});
