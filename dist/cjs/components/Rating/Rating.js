"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Rating = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const utils_1 = require("../../utils");
const useControlled_1 = require("../../internal/useControlled");
const Rating_styles_1 = require("./Rating.styles");
const LABELS = {
    value: (value, max) => `${value} of ${max}`,
    empty: 'Not rated',
};
const Star = ({ fill }) => ((0, jsx_runtime_1.jsx)("svg", { width: "16", height: "16", viewBox: "0 0 16 16", shapeRendering: "crispEdges", "aria-hidden": "true", children: (0, jsx_runtime_1.jsx)("path", { d: "M7.5 .5 L9.5 5.5 L15 5.8 L10.8 9.3 L12.3 15 L7.5 11.8 L2.7 15 L4.2 9.3 L0 5.8 L5.5 5.5 Z", transform: "translate(.5 .5)", fill: fill, stroke: "var(--w95-black)" }) }));
exports.Rating = (0, react_1.forwardRef)(function Rating({ value, defaultValue = null, onChange, max = 5, precision = 1, readOnly = false, disabled = false, name, icon, emptyIcon, labels, className, onPointerLeave, 'aria-label': ariaLabel, ...rest }, ref) {
    const autoName = (0, react_1.useId)();
    const text = { ...LABELS, ...labels };
    const [current, setCurrent] = (0, useControlled_1.useControlled)(value, defaultValue);
    const [hovered, setHovered] = (0, react_1.useState)(null);
    const shown = hovered ?? current ?? 0;
    const choose = (next) => {
        setCurrent(next);
        setHovered(null);
        onChange?.(next);
    };
    const valueText = current === null ? text.empty : text.value(current, max);
    const full = icon ?? (0, jsx_runtime_1.jsx)(Star, { fill: "#FFFF00" });
    const empty = emptyIcon ?? icon ?? (0, jsx_runtime_1.jsx)(Star, { fill: "var(--w95-white)" });
    const isFaded = emptyIcon === undefined && icon !== undefined;
    return ((0, jsx_runtime_1.jsx)("div", { ref: ref, role: readOnly ? 'img' : 'radiogroup', "aria-label": readOnly ? [ariaLabel, valueText].filter(Boolean).join(': ') : ariaLabel, "aria-disabled": (!readOnly && disabled) || undefined, className: (0, utils_1.cx)(Rating_styles_1.ratingClasses.root, disabled && Rating_styles_1.ratingClasses.disabled, className), onPointerLeave: (e) => {
            setHovered(null);
            onPointerLeave?.(e);
        }, ...rest, children: Array.from({ length: max }, (_, i) => {
            const fill = Math.max(0, Math.min(1, shown - i));
            const choices = readOnly ? [] : precision === 0.5 ? [i + 0.5, i + 1] : [i + 1];
            return ((0, jsx_runtime_1.jsxs)("span", { className: Rating_styles_1.ratingClasses.item, children: [choices.map((choice) => ((0, jsx_runtime_1.jsx)("input", { type: "radio", name: name ?? autoName, value: choice, checked: choice === current, disabled: disabled, "aria-label": text.value(choice, max), className: Rating_styles_1.ratingClasses.input, style: { width: `${precision * 100}%`, left: `${(choice - precision - i) * 100}%` }, onChange: () => choose(choice), onClick: () => choice === current && choose(null), onKeyDown: (e) => {
                            if (e.key !== 'Delete' && e.key !== 'Backspace')
                                return;
                            e.preventDefault();
                            if (current !== null)
                                choose(null);
                        }, onPointerEnter: (e) => e.pointerType !== 'touch' && !disabled && setHovered(choice) }, choice))), (0, jsx_runtime_1.jsx)("span", { className: (0, utils_1.cx)(Rating_styles_1.ratingClasses.glyph, isFaded && Rating_styles_1.ratingClasses.faded), "aria-hidden": "true", children: empty }), fill > 0 && ((0, jsx_runtime_1.jsx)("span", { className: Rating_styles_1.ratingClasses.filled, style: { width: `${fill * 100}%` }, "aria-hidden": "true", children: (0, jsx_runtime_1.jsx)("span", { className: Rating_styles_1.ratingClasses.glyph, children: full }) }))] }, i));
        }) }));
});
