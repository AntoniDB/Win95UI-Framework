import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/**
 * Pieces of the diagram. Colors and fonts go inline, not in the CSS file, so
 * that toSvg() can copy them as they are into a standalone document.
 */
import { memo } from 'react';
import { diagramClasses as c } from './DiagramCanvas.styles.js';
import { FRAME, ICON_WIDTH, ROW_HEIGHT, TITLE_HEIGHT } from './geometry.js';
/** Marks what must not reach the exported SVG. */
export const SCREEN_ONLY = { 'data-screen-only': '' };
const textStyle = (theme, bold = false) => ({
    fontFamily: theme.typography.fontFamily,
    fontSize: theme.typography.fontSize.md,
    fontWeight: bold ? theme.typography.fontWeight.bold : theme.typography.fontWeight.normal,
});
function KeyIcon({ x, y, fill }) {
    return (_jsxs("g", { transform: `translate(${x} ${y})`, fill: fill, stroke: "#000000", strokeWidth: 0.75, children: [_jsx("circle", { cx: 3.5, cy: 0, r: 3 }), _jsx("path", { d: "M6.5 -1 H13 V3 H11.2 V1 H9.8 V3 H8 V1 H6.5 Z" }), _jsx("circle", { cx: 3, cy: 0, r: 0.8, fill: "#FFFFFF" })] }));
}
export const NodeView = memo(function NodeView({ node, x, y, width, height, selected, theme, handlers, }) {
    const { colors } = theme;
    const bodyTop = FRAME + TITLE_HEIGHT;
    const text = textStyle(theme);
    return (_jsxs("g", { className: c.node, transform: `translate(${x} ${y})`, role: "button", tabIndex: 0, "aria-label": node.title, "aria-pressed": selected, onPointerDown: (e) => handlers.onPointerDown(e, node.id), onDoubleClick: () => handlers.onDoubleClick(node.id), onKeyDown: (e) => handlers.onKeyDown(e, node.id), onFocus: (e) => handlers.onFocus(e, node.id), children: [_jsx("rect", { width: width, height: height, fill: colors.silver }), _jsx("path", { d: `M0.5 ${height - 0.5} V0.5 H${width - 0.5}`, fill: "none", stroke: colors.buttonHighlight }), _jsx("path", { d: `M0.5 ${height - 0.5} H${width - 0.5} V0.5`, fill: "none", stroke: colors.buttonDarkShadow }), _jsx("path", { d: `M1.5 ${height - 1.5} H${width - 1.5} V1.5`, fill: "none", stroke: colors.buttonShadow }), _jsx("rect", { x: FRAME, y: FRAME, width: width - FRAME * 2, height: TITLE_HEIGHT - 2, fill: colors.navy }), _jsx("text", { x: FRAME + 5, y: FRAME + 14.5, fill: colors.highlightText, style: textStyle(theme, true), children: node.title }), _jsx("rect", { x: FRAME, y: bodyTop, width: width - FRAME * 2, height: height - bodyTop - FRAME, fill: colors.white }), node.rows.map((row, i) => {
                const base = bodyTop + i * ROW_HEIGHT + 13;
                return (_jsxs("g", { children: [(row.pk || row.fk) && (_jsx(KeyIcon, { x: FRAME + 3, y: bodyTop + i * ROW_HEIGHT + 9, fill: row.pk ? '#FFD000' : '#A8C8E8' })), _jsx("text", { x: FRAME + ICON_WIDTH, y: base, fill: colors.black, style: textStyle(theme, row.pk), children: row.label }), row.type && (_jsx("text", { x: width - FRAME - 5, y: base, textAnchor: "end", fill: colors.gray, style: text, children: row.type }))] }, row.id));
            }), selected && (_jsx("rect", { ...SCREEN_ONLY, x: -3.5, y: -3.5, width: width + 7, height: height + 7, fill: "none", stroke: colors.navyLight, strokeWidth: 2 })), _jsx("rect", { ...SCREEN_ONLY, className: c.focus, x: -6.5, y: -6.5, width: width + 13, height: height + 13, fill: "none", stroke: colors.black, strokeDasharray: "1 2" })] }));
});
export const EdgeView = memo(function EdgeView({ path, fromX, fromY, toX, toY, labelX, labelY, label, highlighted, theme, }) {
    const { colors } = theme;
    // the halo keeps the text legible over other lines
    const halo = { stroke: colors.white, strokeWidth: 3, paintOrder: 'stroke', textAnchor: 'middle' };
    return (_jsxs("g", { children: [_jsx("path", { d: path, fill: "none", stroke: colors.black, strokeLinejoin: "miter" }), highlighted && _jsx("path", { ...SCREEN_ONLY, d: path, fill: "none", stroke: colors.navyLight, strokeWidth: 2 }), _jsx("text", { x: fromX, y: fromY - 3, fill: colors.black, ...halo, style: textStyle(theme, true), children: '\u221E' }), _jsx("text", { x: toX, y: toY - 3, fill: colors.black, ...halo, style: textStyle(theme, true), children: "1" }), label && (_jsx("text", { x: labelX, y: labelY + 4, fill: colors.darkGray, ...halo, style: textStyle(theme), children: label }))] }));
});
