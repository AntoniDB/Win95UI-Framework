"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ToolbarSeparator = exports.ToolButton = exports.Toolbar = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const Tooltip_1 = require("../Tooltip");
const utils_1 = require("../../utils");
const Toolbar_styles_1 = require("./Toolbar.styles");
exports.Toolbar = (0, react_1.forwardRef)(function Toolbar({ className, onKeyDown, children, ...rest }, ref) {
    const handleKeyDown = (e) => {
        onKeyDown?.(e);
        if (e.defaultPrevented)
            return;
        // only from a ToolButton: a text field or select in the toolbar keeps its own arrow keys
        const buttons = Array.from(e.currentTarget.querySelectorAll(`.${Toolbar_styles_1.toolbarClasses.button}:not(:disabled)`));
        const idx = buttons.indexOf(e.target);
        if (idx < 0)
            return;
        let next;
        if (e.key === 'ArrowRight')
            next = (idx + 1) % buttons.length;
        else if (e.key === 'ArrowLeft')
            next = (idx - 1 + buttons.length) % buttons.length;
        else if (e.key === 'Home')
            next = 0;
        else if (e.key === 'End')
            next = buttons.length - 1;
        else
            return;
        e.preventDefault();
        buttons[next].focus();
    };
    return ((0, jsx_runtime_1.jsx)("div", { ref: ref, role: "toolbar", className: (0, utils_1.cx)(Toolbar_styles_1.toolbarClasses.root, className), onKeyDown: handleKeyDown, ...rest, children: children }));
});
exports.ToolButton = (0, react_1.forwardRef)(function ToolButton({ icon, label, pressed, tooltip, className, ...rest }, ref) {
    const hasLabel = label !== undefined && label !== null && label !== '';
    const button = ((0, jsx_runtime_1.jsxs)("button", { ref: ref, type: "button", "aria-pressed": pressed, "aria-label": !hasLabel && typeof tooltip === 'string' ? tooltip : undefined, className: (0, utils_1.cx)(Toolbar_styles_1.toolbarClasses.button, 'w95-focusable', pressed && Toolbar_styles_1.toolbarClasses.buttonPressed, className), ...rest, children: [icon && (0, jsx_runtime_1.jsx)("span", { className: Toolbar_styles_1.toolbarClasses.icon, "aria-hidden": "true", children: icon }), hasLabel && (0, jsx_runtime_1.jsx)("span", { children: label })] }));
    return tooltip ? (0, jsx_runtime_1.jsx)(Tooltip_1.Tooltip, { content: tooltip, children: button }) : button;
});
exports.ToolbarSeparator = (0, react_1.forwardRef)(function ToolbarSeparator({ className, ...rest }, ref) {
    return (0, jsx_runtime_1.jsx)("div", { ref: ref, role: "separator", "aria-orientation": "vertical", className: (0, utils_1.cx)(Toolbar_styles_1.toolbarClasses.separator, className), ...rest });
});
