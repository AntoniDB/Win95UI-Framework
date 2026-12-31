"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Timeline = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const utils_1 = require("../../utils");
const Timeline_styles_1 = require("./Timeline.styles");
const LABELS = {
    info: 'Information',
    success: 'Success',
    warning: 'Warning',
    error: 'Error',
};
exports.Timeline = (0, react_1.forwardRef)(function Timeline({ items, align = 'left', labels, className, ...rest }, ref) {
    return ((0, jsx_runtime_1.jsx)("ol", { ref: ref, className: (0, utils_1.cx)(Timeline_styles_1.timelineClasses.root, align === 'alternate' && Timeline_styles_1.timelineClasses.alternate, className), ...rest, children: items.map(({ id, title, time, content, icon, status }) => {
            const name = status && { role: 'img', 'aria-label': labels?.[status] ?? LABELS[status] };
            return ((0, jsx_runtime_1.jsxs)("li", { className: (0, utils_1.cx)(Timeline_styles_1.timelineClasses.item, status && `${Timeline_styles_1.timelineClasses.item}--${status}`), children: [time != null && (0, jsx_runtime_1.jsx)("div", { className: Timeline_styles_1.timelineClasses.time, children: time }), (0, jsx_runtime_1.jsx)("div", { className: Timeline_styles_1.timelineClasses.axis, children: (0, jsx_runtime_1.jsx)("span", { className: icon ? Timeline_styles_1.timelineClasses.icon : Timeline_styles_1.timelineClasses.mark, ...name, children: icon }) }), (0, jsx_runtime_1.jsxs)("div", { className: Timeline_styles_1.timelineClasses.body, children: [(0, jsx_runtime_1.jsx)("div", { className: Timeline_styles_1.timelineClasses.title, children: title }), content] })] }, id));
        }) }));
});
