import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { forwardRef } from 'react';
import { Tooltip } from '../Tooltip/index.js';
import { cx } from '../../utils.js';
import { toolbarClasses as c } from './Toolbar.styles.js';
export const Toolbar = forwardRef(function Toolbar({ className, onKeyDown, children, ...rest }, ref) {
    const handleKeyDown = (e) => {
        onKeyDown?.(e);
        if (e.defaultPrevented)
            return;
        // only from a ToolButton: a text field or select in the toolbar keeps its own arrow keys
        const buttons = Array.from(e.currentTarget.querySelectorAll(`.${c.button}:not(:disabled)`));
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
    return (_jsx("div", { ref: ref, role: "toolbar", className: cx(c.root, className), onKeyDown: handleKeyDown, ...rest, children: children }));
});
export const ToolButton = forwardRef(function ToolButton({ icon, label, pressed, tooltip, className, ...rest }, ref) {
    const hasLabel = label !== undefined && label !== null && label !== '';
    const button = (_jsxs("button", { ref: ref, type: "button", "aria-pressed": pressed, "aria-label": !hasLabel && typeof tooltip === 'string' ? tooltip : undefined, className: cx(c.button, 'w95-focusable', pressed && c.buttonPressed, className), ...rest, children: [icon && _jsx("span", { className: c.icon, "aria-hidden": "true", children: icon }), hasLabel && _jsx("span", { children: label })] }));
    return tooltip ? _jsx(Tooltip, { content: tooltip, children: button }) : button;
});
export const ToolbarSeparator = forwardRef(function ToolbarSeparator({ className, ...rest }, ref) {
    return _jsx("div", { ref: ref, role: "separator", "aria-orientation": "vertical", className: cx(c.separator, className), ...rest });
});
