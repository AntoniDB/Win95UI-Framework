"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ScatterChart = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const ChartFrame_1 = require("./ChartFrame");
const layout_1 = require("./layout");
const scale_1 = require("./scale");
const shapes_1 = require("./shapes");
const values_1 = require("./values");
/** px around a mark that count as pointing at it */
const REACH = 14;
function ScatterChartInner({ data, x: xKey, series, xType, formatX, formatValue, colors = shapes_1.chartColors, legend = series.length > 1, labels, onPointClick, ...rest }, ref) {
    const names = (0, react_1.useMemo)(() => series.map((s, i) => ({ label: s.label ?? s.key, color: s.color ?? colors[i % colors.length], mark: i })), [series, colors]);
    const draw = (0, react_1.useMemo)(() => {
        const raw = data.map((row) => (0, values_1.field)(row, xKey));
        const isDate = xType ? xType === 'date' : raw.some((v) => v instanceof Date);
        const xs = raw.map(isDate ? values_1.toTime : values_1.toNumber);
        // the points of each series, from left to right
        const points = series.map((s) => data
            .flatMap((row, index) => {
            const y = (0, values_1.toNumber)((0, values_1.field)(row, s.key));
            const x = xs[index];
            return x === null || y === null ? [] : [{ x, y, index }];
        })
            .sort((a, b) => a.x - b.x));
        const all = points.flat();
        if (!all.length)
            return null;
        const [x0, x1] = (0, scale_1.extent)(all.map((p) => p.x));
        const [y0, y1] = (0, scale_1.withZero)((0, scale_1.extent)(all.map((p) => p.y)));
        const nameOf = (x) => (formatX ? formatX(isDate ? new Date(x) : x) : isDate ? (0, values_1.formatTime)(x) : (0, values_1.formatPlain)(x));
        return (area, kit) => {
            const yTicks = (0, scale_1.numberTicks)(y0, y1, area.height / 45, all.every((p) => Number.isInteger(p.y)));
            const yTexts = yTicks.at.map(formatValue ? (v) => formatValue(v) : (0, values_1.axisFormat)(yTicks.at));
            // dates start and end with the data: a round year can be far from it
            let [left, right] = [x0, x1];
            let xAt;
            let xTexts;
            if (isDate) {
                const time = (0, scale_1.timeTicks)(x0, x1, Math.max(3, area.width / 85));
                xAt = time.at.length ? time.at : [x0];
                xTexts = xAt.map((t) => (formatX ? formatX(new Date(t)) : time.at.length ? time.format(t) : (0, values_1.formatTime)(t)));
            }
            else {
                const ticks = (0, scale_1.numberTicks)(...(0, scale_1.withZero)([x0, x1]), Math.max(3, area.width / 80), all.every((p) => Number.isInteger(p.x)));
                [left, right, xAt] = [ticks.lo, ticks.hi, ticks.at];
                xTexts = xAt.map(formatX ? (v) => formatX(v) : (0, values_1.axisFormat)(xAt, values_1.formatPlain));
            }
            const plot = (0, layout_1.layoutPlot)(area, kit, yTexts, xTexts, null);
            const inset = isDate ? 6 : 0;
            const xOf = (v) => (right > left ? plot.x + inset + ((v - left) / (right - left)) * (plot.width - inset * 2) : plot.x + plot.width / 2);
            const yOf = (v) => plot.y + ((yTicks.hi - v) / (yTicks.hi - yTicks.lo)) * plot.height;
            // with many, smaller ones hide less
            const radius = all.length > 2000 ? 2 : all.length > 300 ? 3 : 4;
            const { colors: theme } = kit.theme;
            return {
                series: series.length,
                count: (s) => points[s]?.length ?? 0,
                marks: ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(layout_1.Axes, { plot: plot, kit: kit, left: yTicks.at.map((v, i) => ({ at: yOf(v), text: yTexts[i] })), bottom: xAt.map((v, i) => ({ at: xOf(v), text: xTexts[i] })), grid: ['left', 'bottom'], zero: yTicks.lo < 0 && yTicks.hi > 0 ? { y: yOf(0) } : undefined }), points.map((list, s) => ((0, jsx_runtime_1.jsx)("g", { fill: names[s].color, children: radius === 4 ? (
                            // each one with its edge, to tell apart those that overlap
                            list.map((p) => (0, jsx_runtime_1.jsx)("path", { d: (0, shapes_1.markPath)(s, xOf(p.x), yOf(p.y), radius), stroke: theme.white }, p.index))) : ((0, jsx_runtime_1.jsx)("path", { d: list.map((p) => (0, shapes_1.markPath)(s, xOf(p.x), yOf(p.y), radius)).join(''), fillOpacity: 0.7 })) }, series[s].key)))] })),
                pick: (px, py) => {
                    let best = null;
                    let distance = REACH ** 2;
                    for (let s = 0; s < points.length; s++) {
                        const list = points[s];
                        for (let index = 0; index < list.length; index++) {
                            const d = (xOf(list[index].x) - px) ** 2 + (yOf(list[index].y) - py) ** 2;
                            // on a tie, the one drawn on top
                            if (d <= distance)
                                [best, distance] = [{ index, series: s }, d];
                        }
                    }
                    return best;
                },
                tip: ({ index, series: s }) => {
                    const p = points[s][index];
                    return {
                        x: xOf(p.x),
                        y: yOf(p.y),
                        title: nameOf(p.x),
                        active: 0,
                        rows: [{ label: names[s].label, color: names[s].color, value: (formatValue ?? values_1.formatNumber)(p.y) }],
                    };
                },
                highlight: ({ index, series: s }) => {
                    const p = points[s][index];
                    return (0, jsx_runtime_1.jsx)("path", { d: (0, shapes_1.markPath)(s, xOf(p.x), yOf(p.y), 5.5), fill: names[s].color, stroke: theme.black });
                },
                target: ({ index, series: s }) => {
                    const p = points[s][index];
                    return { row: data[p.index], index: p.index, key: series[s].key, value: p.y };
                },
                jump: ({ index, series: from }, to) => (0, scale_1.nearest)(points[to].map((p) => p.x), points[from][index].x),
            };
        };
    }, [data, xKey, series, names, xType, formatX, formatValue]);
    const items = (0, react_1.useMemo)(() => (legend ? names : []), [legend, names]);
    return (0, jsx_runtime_1.jsx)(ChartFrame_1.ChartFrame, { ...rest, ref: ref, draw: draw, items: items, noData: labels?.noData ?? ChartFrame_1.LABELS.noData, onPress: onPointClick });
}
/** A mark per row, where two of its values cross. */
exports.ScatterChart = (0, react_1.forwardRef)(ScatterChartInner);
