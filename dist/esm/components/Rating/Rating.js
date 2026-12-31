import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { forwardRef, useId, useState } from 'react';
import { cx } from '../../utils.js';
import { useControlled } from '../../internal/useControlled.js';
import { ratingClasses as c } from './Rating.styles.js';
const LABELS = {
    value: (value, max) => `${value} of ${max}`,
    empty: 'Not rated',
};
const Star = ({ fill }) => (_jsx("svg", { width: "16", height: "16", viewBox: "0 0 16 16", shapeRendering: "crispEdges", "aria-hidden": "true", children: _jsx("path", { d: "M7.5 .5 L9.5 5.5 L15 5.8 L10.8 9.3 L12.3 15 L7.5 11.8 L2.7 15 L4.2 9.3 L0 5.8 L5.5 5.5 Z", transform: "translate(.5 .5)", fill: fill, stroke: "var(--w95-black)" }) }));
export const Rating = forwardRef(function Rating({ value, defaultValue = null, onChange, max = 5, precision = 1, readOnly = false, disabled = false, name, icon, emptyIcon, labels, className, onPointerLeave, 'aria-label': ariaLabel, ...rest }, ref) {
    const autoName = useId();
    const text = { ...LABELS, ...labels };
    const [current, setCurrent] = useControlled(value, defaultValue);
    const [hovered, setHovered] = useState(null);
    const shown = hovered ?? current ?? 0;
    const choose = (next) => {
        setCurrent(next);
        setHovered(null);
        onChange?.(next);
    };
    const valueText = current === null ? text.empty : text.value(current, max);
    const full = icon ?? _jsx(Star, { fill: "#FFFF00" });
    const empty = emptyIcon ?? icon ?? _jsx(Star, { fill: "var(--w95-white)" });
    const isFaded = emptyIcon === undefined && icon !== undefined;
    return (_jsx("div", { ref: ref, role: readOnly ? 'img' : 'radiogroup', "aria-label": readOnly ? [ariaLabel, valueText].filter(Boolean).join(': ') : ariaLabel, "aria-disabled": (!readOnly && disabled) || undefined, className: cx(c.root, disabled && c.disabled, className), onPointerLeave: (e) => {
            setHovered(null);
            onPointerLeave?.(e);
        }, ...rest, children: Array.from({ length: max }, (_, i) => {
            const fill = Math.max(0, Math.min(1, shown - i));
            const choices = readOnly ? [] : precision === 0.5 ? [i + 0.5, i + 1] : [i + 1];
            return (_jsxs("span", { className: c.item, children: [choices.map((choice) => (_jsx("input", { type: "radio", name: name ?? autoName, value: choice, checked: choice === current, disabled: disabled, "aria-label": text.value(choice, max), className: c.input, style: { width: `${precision * 100}%`, left: `${(choice - precision - i) * 100}%` }, onChange: () => choose(choice), onClick: () => choice === current && choose(null), onKeyDown: (e) => {
                            if (e.key !== 'Delete' && e.key !== 'Backspace')
                                return;
                            e.preventDefault();
                            if (current !== null)
                                choose(null);
                        }, onPointerEnter: (e) => e.pointerType !== 'touch' && !disabled && setHovered(choice) }, choice))), _jsx("span", { className: cx(c.glyph, isFaded && c.faded), "aria-hidden": "true", children: empty }), fill > 0 && (_jsx("span", { className: c.filled, style: { width: `${fill * 100}%` }, "aria-hidden": "true", children: _jsx("span", { className: c.glyph, children: full }) }))] }, i));
        }) }));
});
