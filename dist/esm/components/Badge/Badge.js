import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { forwardRef } from 'react';
import { cx } from '../../utils.js';
import { badgeClasses as c } from './Badge.styles.js';
function counterText(content, max, showZero) {
    if (content === 0 && !showZero)
        return null;
    if (typeof content === 'number' && content > max)
        return `${max}+`;
    return typeof content === 'boolean' || content === '' ? null : content ?? null;
}
export const Badge = forwardRef(function Badge(props, ref) {
    const { variant = 'raised', onDelete, deleteLabel = 'Remove', badgeContent, max = 99, showZero = false, dot = false, className, children, ...rest } = props;
    // by the presence of the prop, so the children do not become a label when the counter empties
    if ('badgeContent' in props || 'dot' in props) {
        const text = counterText(badgeContent, max, showZero);
        return (_jsxs("span", { ref: ref, className: cx(c.anchor, className), ...rest, children: [children, dot ? _jsx("span", { className: c.dot, "aria-hidden": "true" }) : text !== null && _jsx("span", { className: c.count, children: text })] }));
    }
    return (_jsxs("span", { ref: ref, className: cx(c.root, variant === 'sunken' && c.sunken, className), ...rest, children: [children, onDelete && (_jsx("button", { type: "button", className: c.delete, "aria-label": deleteLabel, onClick: onDelete, children: "x" }))] }));
});
