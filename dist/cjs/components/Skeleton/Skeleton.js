"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Skeleton = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const utils_1 = require("../../utils");
const Skeleton_styles_1 = require("./Skeleton.styles");
exports.Skeleton = (0, react_1.forwardRef)(function Skeleton({ variant = 'text', lines = 1, width, height, animated = true, className, style, ...rest }, ref) {
    return ((0, jsx_runtime_1.jsx)("div", { ref: ref, "aria-hidden": "true", className: (0, utils_1.cx)(Skeleton_styles_1.skeletonClasses.root, animated && Skeleton_styles_1.skeletonClasses.animated, className), style: { width, ...style }, ...rest, children: variant === 'rect' ? ((0, jsx_runtime_1.jsx)("div", { className: Skeleton_styles_1.skeletonClasses.rect, style: { height } })) : (Array.from({ length: lines }, (_, i) => ((0, jsx_runtime_1.jsx)("div", { className: Skeleton_styles_1.skeletonClasses.line, style: { height, width: lines > 1 && i === lines - 1 ? '60%' : undefined } }, i)))) }));
});
