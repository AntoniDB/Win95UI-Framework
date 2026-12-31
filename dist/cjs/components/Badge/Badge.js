"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Badge = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const utils_1 = require("../../utils");
const Badge_styles_1 = require("./Badge.styles");
function counterText(content, max, showZero) {
    if (content === 0 && !showZero)
        return null;
    if (typeof content === 'number' && content > max)
        return `${max}+`;
    return typeof content === 'boolean' || content === '' ? null : content ?? null;
}
exports.Badge = (0, react_1.forwardRef)(function Badge(props, ref) {
    const { variant = 'raised', onDelete, deleteLabel = 'Remove', badgeContent, max = 99, showZero = false, dot = false, className, children, ...rest } = props;
    // by the presence of the prop, so the children do not become a label when the counter empties
    if ('badgeContent' in props || 'dot' in props) {
        const text = counterText(badgeContent, max, showZero);
        return ((0, jsx_runtime_1.jsxs)("span", { ref: ref, className: (0, utils_1.cx)(Badge_styles_1.badgeClasses.anchor, className), ...rest, children: [children, dot ? (0, jsx_runtime_1.jsx)("span", { className: Badge_styles_1.badgeClasses.dot, "aria-hidden": "true" }) : text !== null && (0, jsx_runtime_1.jsx)("span", { className: Badge_styles_1.badgeClasses.count, children: text })] }));
    }
    return ((0, jsx_runtime_1.jsxs)("span", { ref: ref, className: (0, utils_1.cx)(Badge_styles_1.badgeClasses.root, variant === 'sunken' && Badge_styles_1.badgeClasses.sunken, className), ...rest, children: [children, onDelete && ((0, jsx_runtime_1.jsx)("button", { type: "button", className: Badge_styles_1.badgeClasses.delete, "aria-label": deleteLabel, onClick: onDelete, children: "x" }))] }));
});
