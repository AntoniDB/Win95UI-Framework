"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.textStyle = void 0;
exports.fitText = fitText;
exports.layoutPlot = layoutPlot;
exports.Axes = Axes;
exports.layoutLegend = layoutLegend;
const jsx_runtime_1 = require("react/jsx-runtime");
const shapes_1 = require("./shapes");
const LINE = 16;
/** For each <text>: the base CSS gives a size to all the elements, so they do not inherit it. */
const textStyle = ({ typography }, isTitle = false) => ({
    fontFamily: typography.fontFamily,
    fontSize: isTitle ? typography.fontSize.md : typography.fontSize.sm,
    fontWeight: isTitle ? typography.fontWeight.bold : typography.fontWeight.normal,
});
exports.textStyle = textStyle;
/** Cuts a text that does not fit. */
function fitText(text, width, measure) {
    if (measure(text) <= width)
        return text;
    let lo = 0;
    let hi = text.length;
    while (lo < hi) {
        const middle = (lo + hi + 1) >> 1;
        if (measure(`${text.slice(0, middle)}...`) <= width)
            lo = middle;
        else
            hi = middle - 1;
    }
    return lo ? `${text.slice(0, lo)}...` : '';
}
const widest = (labels, measure) => labels.reduce((max, label) => Math.max(max, measure(label)), 0);
/** What is left for the data once the labels of the axes have their room. */
function layoutPlot(area, { measure }, left, bottom, bands) {
    const leftWidth = Math.min(widest(left, measure), area.width * 0.4);
    let x = area.x + leftWidth + 8;
    const right = area.x + area.width - 8;
    // names that do not fit side by side are turned, if that is enough to see them all
    const gaps = Math.max(1, bands === 'bottom' ? bottom.length : bottom.length - 1);
    const natural = widest(bottom, measure);
    const slot = (right - x) / gaps;
    const isRotated = bands === 'bottom' && slot >= LINE && natural + 6 > slot;
    const bottomWidth = isRotated ? Math.min(natural, 110, (area.height * 0.4) / 0.71) : Math.min(natural, bands ? Math.max(60, (right - x) / 3) : 140);
    if (isRotated)
        x = Math.max(x, area.x + bottomWidth * 0.71 - slot / 2);
    const y = area.y + 7;
    const height = Math.max(0, area.y + area.height - y - (isRotated ? bottomWidth * 0.71 + 14 : 20));
    return {
        x,
        y,
        width: Math.max(0, right - x),
        height,
        labels: { left: leftWidth, bottom: bottomWidth, isRotated },
        every: {
            left: bands === 'left' ? Math.max(1, Math.ceil((LINE - 2) / (height / Math.max(1, left.length)))) : 1,
            bottom: isRotated ? 1 : Math.max(1, Math.ceil((bottomWidth + 7) / slot)),
        },
    };
}
function Axes({ plot, kit, left, bottom, grid, zero, }) {
    const { colors } = kit.theme;
    const style = (0, exports.textStyle)(kit.theme);
    const { x, y, width, height } = plot;
    const px = (v) => Math.round(v) + 0.5;
    const across = (at) => `M${px(x)} ${px(at)}H${px(x + width)}`;
    const down = (at) => `M${px(at)} ${px(y)}V${px(y + height)}`;
    const end = x + width + 8;
    return ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("path", { d: (grid.includes('left') ? left.map((l) => across(l.at)).join('') : '') + (grid.includes('bottom') ? bottom.map((l) => down(l.at)).join('') : ''), stroke: colors.buttonFace, fill: "none" }), (0, jsx_runtime_1.jsx)("path", { d: down(x) + across(y + height), stroke: colors.gray, fill: "none" }), zero && (0, jsx_runtime_1.jsx)("path", { d: 'x' in zero ? down(zero.x) : across(zero.y), stroke: colors.gray, fill: "none" }), (0, jsx_runtime_1.jsx)("g", { fill: colors.black, textAnchor: "end", children: left.map((l, i) => i % plot.every.left ? null : ((0, jsx_runtime_1.jsx)("text", { style: style, x: x - 6, y: l.at + 4, children: fitText(l.text, plot.labels.left, kit.measure) }, i))) }), (0, jsx_runtime_1.jsx)("g", { fill: colors.black, textAnchor: plot.labels.isRotated ? 'end' : 'middle', children: bottom.map((l, i) => {
                    if (i % plot.every.bottom)
                        return null;
                    const text = fitText(l.text, plot.labels.bottom, kit.measure);
                    if (plot.labels.isRotated) {
                        const [tx, ty] = [l.at + 4, y + height + 12];
                        return (0, jsx_runtime_1.jsx)("text", { style: style, x: tx, y: ty, transform: `rotate(-45 ${tx} ${ty})`, children: text }, i);
                    }
                    return (0, jsx_runtime_1.jsx)("text", { style: style, x: Math.max(kit.measure(text) / 2 + 2, Math.min(l.at, end - kit.measure(text) / 2)), y: y + height + 15, children: text }, i);
                }) })] }));
}
const KEY = 16;
/** Splits an area between the chart and its legend. */
function layoutLegend(items, side, area, { theme, measure }) {
    const longest = Math.min(140, area.width * 0.4);
    const texts = items.map((item) => fitText(item.label, longest, measure));
    const places = [];
    let rest;
    let extra = 0;
    if (side === 'right' && area.width >= 300 && items.length * LINE <= area.height) {
        const width = KEY + widest(texts, measure);
        const top = area.y + (area.height - items.length * LINE) / 2;
        items.forEach((_, i) => places.push({ x: area.x + area.width - width, y: top + i * LINE }));
        rest = { ...area, width: area.width - width - 12 };
    }
    else {
        const rows = [];
        texts.forEach((text, i) => {
            const width = KEY + measure(text) + 12;
            const row = rows[rows.length - 1];
            if (row && row.width + width <= area.width) {
                row.items.push(i);
                row.width += width;
            }
            else
                rows.push({ items: [i], width });
        });
        // the data comes first: with too many series, the legend is cut
        const shown = rows.slice(0, Math.max(1, Math.floor((area.height * 0.35) / LINE)));
        extra = items.length - shown.reduce((sum, row) => sum + row.items.length, 0);
        const top = area.y + area.height - shown.length * LINE;
        shown.forEach((row, r) => {
            let x = area.x + (area.width - row.width + 12) / 2;
            for (const i of row.items) {
                places[i] = { x, y: top + r * LINE };
                x += KEY + measure(texts[i]) + 12;
            }
        });
        rest = { ...area, height: area.height - shown.length * LINE - 6 };
    }
    const style = (0, exports.textStyle)(theme);
    const legend = ((0, jsx_runtime_1.jsxs)("g", { fill: theme.colors.black, children: [places.map(({ x, y }, i) => {
                const { color, mark, isLine } = items[i];
                return ((0, jsx_runtime_1.jsxs)("g", { children: [isLine && (0, jsx_runtime_1.jsx)("path", { d: `M${x - 2} ${y + 8}h14`, stroke: color, strokeWidth: 2 }), (0, jsx_runtime_1.jsx)("path", { d: mark === undefined ? (0, shapes_1.boxPath)({ x, y: y + 3, width: 10, height: 10 }) : (0, shapes_1.markPath)(mark, x + 5, y + 8, 4), fill: color }), (0, jsx_runtime_1.jsx)("text", { style: style, x: x + KEY, y: y + 12, children: texts[i] })] }, i));
            }), extra > 0 && (0, jsx_runtime_1.jsx)("text", { style: style, x: area.x + area.width, y: area.y + area.height - 4, textAnchor: "end", children: `+${extra}` })] }));
    return { rest, legend };
}
