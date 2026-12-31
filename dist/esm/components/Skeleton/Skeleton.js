import { jsx as _jsx } from "react/jsx-runtime";
import { forwardRef } from 'react';
import { cx } from '../../utils.js';
import { skeletonClasses as c } from './Skeleton.styles.js';
export const Skeleton = forwardRef(function Skeleton({ variant = 'text', lines = 1, width, height, animated = true, className, style, ...rest }, ref) {
    return (_jsx("div", { ref: ref, "aria-hidden": "true", className: cx(c.root, animated && c.animated, className), style: { width, ...style }, ...rest, children: variant === 'rect' ? (_jsx("div", { className: c.rect, style: { height } })) : (Array.from({ length: lines }, (_, i) => (_jsx("div", { className: c.line, style: { height, width: lines > 1 && i === lines - 1 ? '60%' : undefined } }, i)))) }));
});
