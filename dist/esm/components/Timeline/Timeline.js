import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { forwardRef } from 'react';
import { cx } from '../../utils.js';
import { timelineClasses as c } from './Timeline.styles.js';
const LABELS = {
    info: 'Information',
    success: 'Success',
    warning: 'Warning',
    error: 'Error',
};
export const Timeline = forwardRef(function Timeline({ items, align = 'left', labels, className, ...rest }, ref) {
    return (_jsx("ol", { ref: ref, className: cx(c.root, align === 'alternate' && c.alternate, className), ...rest, children: items.map(({ id, title, time, content, icon, status }) => {
            const name = status && { role: 'img', 'aria-label': labels?.[status] ?? LABELS[status] };
            return (_jsxs("li", { className: cx(c.item, status && `${c.item}--${status}`), children: [time != null && _jsx("div", { className: c.time, children: time }), _jsx("div", { className: c.axis, children: _jsx("span", { className: icon ? c.icon : c.mark, ...name, children: icon }) }), _jsxs("div", { className: c.body, children: [_jsx("div", { className: c.title, children: title }), content] })] }, id));
        }) }));
});
