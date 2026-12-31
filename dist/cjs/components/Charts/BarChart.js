"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BarChart = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const ChartFrame_1 = require("./ChartFrame");
const layout_1 = require("./layout");
const scale_1 = require("./scale");
const shapes_1 = require("./shapes");
const values_1 = require("./values");
const MAX_BAR = 32;
function BarChartInner({ data, x: xKey, series, stacked = false, horizontal = false, formatX = values_1.formatCategory, formatValue, colors = shapes_1.chartColors, legend = series.length > 1, labels, onPointClick, ...rest }, ref) {
    const names = (0, react_1.useMemo)(() => series.map((s, i) => ({ label: s.label ?? s.key, color: s.color ?? colors[i % colors.length] })), [series, colors]);
    const draw = (0, react_1.useMemo)(() => {
        const values = series.map((s) => data.map((row) => (0, values_1.toNumber)((0, values_1.field)(row, s.key))));
        if (!values.some((list) => list.some((v) => v !== null)))
            return null;
        const titles = data.map((row) => formatX((0, values_1.field)(row, xKey)));
        // where each bar starts and ends; stacked, the negative ones go down from zero
        const up = data.map(() => 0);
        const down = data.map(() => 0);
        const spans = values.map((list) => list.map((v, i) => {
            if (v === null)
                return null;
            if (!stacked)
                return [0, v];
            const total = v < 0 ? down : up;
            const from = total[i];
            total[i] += v;
            return [from, total[i]];
        }));
        const [lo, hi] = (0, scale_1.extent)([0, ...spans.flatMap((list) => list.map((s) => s && s[1]))]);
        const isWhole = values.every((list) => list.every((v) => v === null || Number.isInteger(v)));
        return (area, kit) => {
            const ticks = (0, scale_1.numberTicks)(lo, hi, horizontal ? area.width / 90 : area.height / 45, isWhole);
            const format = formatValue ?? (0, values_1.axisFormat)(ticks.at);
            const tickTexts = ticks.at.map((v) => format(v));
            const plot = horizontal
                ? (0, layout_1.layoutPlot)(area, kit, titles, tickTexts, 'left')
                : (0, layout_1.layoutPlot)(area, kit, tickTexts, titles, 'bottom');
            const start = horizontal ? plot.y : plot.x;
            const slot = (horizontal ? plot.height : plot.width) / data.length;
            const scale = (horizontal ? plot.width : plot.height) / (ticks.hi - ticks.lo);
            const at = (v) => Math.round(horizontal ? plot.x + (v - ticks.lo) * scale : plot.y + (ticks.hi - v) * scale);
            const perSlot = stacked ? 1 : series.length;
            let step = Math.min(MAX_BAR, (slot * (slot > 6 ? 0.76 : 1)) / perSlot);
            if (step >= 3)
                step = Math.floor(step); // sharp edges
            const gap = step >= 8 ? 2 : step >= 4 ? 1 : 0;
            const barOf = (s, i) => {
                const span = spans[s][i];
                if (!span)
                    return null;
                let across = start + slot * (i + 0.5) - (step * perSlot) / 2 + (stacked ? 0 : step * s);
                if (step >= 3)
                    across = Math.round(across);
                const thickness = Math.max(0.5, step - (stacked ? 0 : gap));
                const [a, b] = [at(span[0]), at(span[1])];
                let from = Math.min(a, b);
                let length = Math.abs(a - b);
                if (stacked && length > 3 && span[0] !== 0) {
                    // a line of background between a piece and the one before
                    length -= 1;
                    if (a < b)
                        from += 1;
                }
                // a small value is not the same as nothing
                if (!stacked && length < 1 && span[1] !== 0) {
                    if (horizontal ? span[1] < 0 : span[1] > 0)
                        from -= 1;
                    length = 1;
                }
                return horizontal
                    ? { x: from, y: across, width: length, height: thickness }
                    : { x: across, y: from, width: thickness, height: length };
            };
            const centers = titles.map((text, i) => ({ at: start + slot * (i + 0.5), text }));
            const scaleLabels = ticks.at.map((v, i) => ({ at: at(v), text: tickTexts[i] }));
            return {
                series: series.length,
                count: () => data.length,
                isVertical: horizontal,
                marks: ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(layout_1.Axes, { plot: plot, kit: kit, left: horizontal ? centers : scaleLabels, bottom: horizontal ? scaleLabels : centers, grid: [horizontal ? 'bottom' : 'left'], zero: horizontal ? { x: at(0) } : { y: at(0) } }), series.map((s, i) => {
                            let path = '';
                            for (let j = 0; j < data.length; j++) {
                                const bar = barOf(i, j);
                                if (bar && bar.width && bar.height)
                                    path += (0, shapes_1.boxPath)(bar);
                            }
                            return (0, jsx_runtime_1.jsx)("path", { d: path, fill: names[i].color }, s.key);
                        })] })),
                pick: (px, py) => {
                    if (px < plot.x || px > plot.x + plot.width || py < plot.y || py > plot.y + plot.height)
                        return null;
                    const index = Math.min(data.length - 1, Math.floor(((horizontal ? py : px) - start) / slot));
                    // a bit larger than the bar, which can be very short
                    const hit = series.findIndex((_, s) => {
                        const bar = barOf(s, index);
                        if (!bar)
                            return false;
                        const [mx, my] = stacked ? [0, 0] : horizontal ? [4, 1] : [1, 4];
                        return px >= bar.x - mx && px <= bar.x + bar.width + mx && py >= bar.y - my && py <= bar.y + bar.height + my;
                    });
                    return { index, series: hit };
                },
                tip: ({ index, series: active }) => {
                    const bar = active < 0 ? null : barOf(active, index);
                    const center = start + slot * (index + 0.5);
                    return {
                        x: horizontal ? (bar ? bar.x + bar.width : at(0)) : center + (step * perSlot) / 2 - 8,
                        y: horizontal ? center : (bar?.y ?? plot.y),
                        title: titles[index],
                        active,
                        rows: names.map(({ label, color }, s) => {
                            const value = values[s][index];
                            return { label, color, value: value === null ? 'NULL' : (formatValue ?? values_1.formatNumber)(value) };
                        }),
                    };
                },
                highlight: ({ index, series: active }) => {
                    const bar = active < 0 ? null : barOf(active, index);
                    return bar && (0, jsx_runtime_1.jsx)("path", { d: (0, shapes_1.boxPath)({ x: bar.x - 0.5, y: bar.y - 0.5, width: bar.width + 1, height: bar.height + 1 }), fill: "none", stroke: kit.theme.colors.black });
                },
                target: ({ index, series: s }) => {
                    const value = values[s][index];
                    return value === null ? null : { row: data[index], index, key: series[s].key, value };
                },
            };
        };
    }, [data, xKey, series, names, stacked, horizontal, formatX, formatValue]);
    const items = (0, react_1.useMemo)(() => (legend ? names : []), [legend, names]);
    return (0, jsx_runtime_1.jsx)(ChartFrame_1.ChartFrame, { ...rest, ref: ref, draw: draw, items: items, noData: labels?.noData ?? ChartFrame_1.LABELS.noData, onPress: onPointClick });
}
/** Vertical or horizontal bars, one per row and series. */
exports.BarChart = (0, react_1.forwardRef)(BarChartInner);
