"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EdgeView = exports.NodeView = exports.SCREEN_ONLY = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
/**
 * Pieces of the diagram. Colors and fonts go inline, not in the CSS file, so
 * that toSvg() can copy them as they are into a standalone document.
 */
const react_1 = require("react");
const DiagramCanvas_styles_1 = require("./DiagramCanvas.styles");
const geometry_1 = require("./geometry");
/** Marks what must not reach the exported SVG. */
exports.SCREEN_ONLY = { 'data-screen-only': '' };
const textStyle = (theme, bold = false) => ({
    fontFamily: theme.typography.fontFamily,
    fontSize: theme.typography.fontSize.md,
    fontWeight: bold ? theme.typography.fontWeight.bold : theme.typography.fontWeight.normal,
});
function KeyIcon({ x, y, fill }) {
    return ((0, jsx_runtime_1.jsxs)("g", { transform: `translate(${x} ${y})`, fill: fill, stroke: "#000000", strokeWidth: 0.75, children: [(0, jsx_runtime_1.jsx)("circle", { cx: 3.5, cy: 0, r: 3 }), (0, jsx_runtime_1.jsx)("path", { d: "M6.5 -1 H13 V3 H11.2 V1 H9.8 V3 H8 V1 H6.5 Z" }), (0, jsx_runtime_1.jsx)("circle", { cx: 3, cy: 0, r: 0.8, fill: "#FFFFFF" })] }));
}
exports.NodeView = (0, react_1.memo)(function NodeView({ node, x, y, width, height, selected, theme, handlers, }) {
    const { colors } = theme;
    const bodyTop = geometry_1.FRAME + geometry_1.TITLE_HEIGHT;
    const text = textStyle(theme);
    return ((0, jsx_runtime_1.jsxs)("g", { className: DiagramCanvas_styles_1.diagramClasses.node, transform: `translate(${x} ${y})`, role: "button", tabIndex: 0, "aria-label": node.title, "aria-pressed": selected, onPointerDown: (e) => handlers.onPointerDown(e, node.id), onDoubleClick: () => handlers.onDoubleClick(node.id), onKeyDown: (e) => handlers.onKeyDown(e, node.id), onFocus: (e) => handlers.onFocus(e, node.id), children: [(0, jsx_runtime_1.jsx)("rect", { width: width, height: height, fill: colors.silver }), (0, jsx_runtime_1.jsx)("path", { d: `M0.5 ${height - 0.5} V0.5 H${width - 0.5}`, fill: "none", stroke: colors.buttonHighlight }), (0, jsx_runtime_1.jsx)("path", { d: `M0.5 ${height - 0.5} H${width - 0.5} V0.5`, fill: "none", stroke: colors.buttonDarkShadow }), (0, jsx_runtime_1.jsx)("path", { d: `M1.5 ${height - 1.5} H${width - 1.5} V1.5`, fill: "none", stroke: colors.buttonShadow }), (0, jsx_runtime_1.jsx)("rect", { x: geometry_1.FRAME, y: geometry_1.FRAME, width: width - geometry_1.FRAME * 2, height: geometry_1.TITLE_HEIGHT - 2, fill: colors.navy }), (0, jsx_runtime_1.jsx)("text", { x: geometry_1.FRAME + 5, y: geometry_1.FRAME + 14.5, fill: colors.highlightText, style: textStyle(theme, true), children: node.title }), (0, jsx_runtime_1.jsx)("rect", { x: geometry_1.FRAME, y: bodyTop, width: width - geometry_1.FRAME * 2, height: height - bodyTop - geometry_1.FRAME, fill: colors.white }), node.rows.map((row, i) => {
                const base = bodyTop + i * geometry_1.ROW_HEIGHT + 13;
                return ((0, jsx_runtime_1.jsxs)("g", { children: [(row.pk || row.fk) && ((0, jsx_runtime_1.jsx)(KeyIcon, { x: geometry_1.FRAME + 3, y: bodyTop + i * geometry_1.ROW_HEIGHT + 9, fill: row.pk ? '#FFD000' : '#A8C8E8' })), (0, jsx_runtime_1.jsx)("text", { x: geometry_1.FRAME + geometry_1.ICON_WIDTH, y: base, fill: colors.black, style: textStyle(theme, row.pk), children: row.label }), row.type && ((0, jsx_runtime_1.jsx)("text", { x: width - geometry_1.FRAME - 5, y: base, textAnchor: "end", fill: colors.gray, style: text, children: row.type }))] }, row.id));
            }), selected && ((0, jsx_runtime_1.jsx)("rect", { ...exports.SCREEN_ONLY, x: -3.5, y: -3.5, width: width + 7, height: height + 7, fill: "none", stroke: colors.navyLight, strokeWidth: 2 })), (0, jsx_runtime_1.jsx)("rect", { ...exports.SCREEN_ONLY, className: DiagramCanvas_styles_1.diagramClasses.focus, x: -6.5, y: -6.5, width: width + 13, height: height + 13, fill: "none", stroke: colors.black, strokeDasharray: "1 2" })] }));
});
exports.EdgeView = (0, react_1.memo)(function EdgeView({ path, fromX, fromY, toX, toY, labelX, labelY, label, highlighted, theme, }) {
    const { colors } = theme;
    // the halo keeps the text legible over other lines
    const halo = { stroke: colors.white, strokeWidth: 3, paintOrder: 'stroke', textAnchor: 'middle' };
    return ((0, jsx_runtime_1.jsxs)("g", { children: [(0, jsx_runtime_1.jsx)("path", { d: path, fill: "none", stroke: colors.black, strokeLinejoin: "miter" }), highlighted && (0, jsx_runtime_1.jsx)("path", { ...exports.SCREEN_ONLY, d: path, fill: "none", stroke: colors.navyLight, strokeWidth: 2 }), (0, jsx_runtime_1.jsx)("text", { x: fromX, y: fromY - 3, fill: colors.black, ...halo, style: textStyle(theme, true), children: '\u221E' }), (0, jsx_runtime_1.jsx)("text", { x: toX, y: toY - 3, fill: colors.black, ...halo, style: textStyle(theme, true), children: "1" }), label && ((0, jsx_runtime_1.jsx)("text", { x: labelX, y: labelY + 4, fill: colors.darkGray, ...halo, style: textStyle(theme), children: label }))] }));
});
