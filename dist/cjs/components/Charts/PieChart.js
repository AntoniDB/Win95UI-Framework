"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PieChart = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const theme_1 = require("../../theme");
const ChartFrame_1 = require("./ChartFrame");
const layout_1 = require("./layout");
const shapes_1 = require("./shapes");
const values_1 = require("./values");
const HOLE = 0.55;
/** a slice under this share has no room for its percentage */
const MIN_LABEL = 0.045;
function PieChartInner({ data, name: nameKey, value: valueKey, donut = false, effect3d = false, maxSlices = 8, showPercent = true, formatValue = values_1.formatNumber, colors = shapes_1.chartColors, legend = true, labels, onPointClick, ...rest }, ref) {
    const { colors: theme } = (0, theme_1.useTheme)();
    const others = labels?.others ?? ChartFrame_1.LABELS.others;
    const slices = (0, react_1.useMemo)(() => {
        // zero, NULL and negative values have no slice
        const all = data.flatMap((row) => {
            const value = (0, values_1.toNumber)((0, values_1.field)(row, valueKey));
            return value && value > 0 ? [{ name: (0, values_1.formatCategory)((0, values_1.field)(row, nameKey)), value, rows: [row] }] : [];
        });
        let kept = all;
        if (all.length > Math.max(1, maxSlices)) {
            // the largest ones, where they were
            const largest = new Set([...all].sort((a, b) => b.value - a.value).slice(0, Math.max(1, maxSlices) - 1));
            const joined = all.filter((s) => !largest.has(s));
            kept = [
                ...all.filter((s) => largest.has(s)),
                { name: others, value: joined.reduce((sum, s) => sum + s.value, 0), rows: joined.flatMap((s) => s.rows) },
            ];
        }
        const total = kept.reduce((sum, s) => sum + s.value, 0);
        let angle = -Math.PI / 2;
        return kept.map((s, i) => {
            const share = s.value / total;
            const from = angle;
            angle += share * Math.PI * 2;
            const color = kept !== all && i === kept.length - 1 ? theme.gray : colors[i % colors.length];
            return { ...s, share, from, to: angle, color };
        });
    }, [data, nameKey, valueKey, maxSlices, others, colors, theme.gray]);
    const draw = (0, react_1.useMemo)(() => {
        if (!slices.length)
            return null;
        return (area, kit) => {
            const is3d = effect3d && !donut;
            const [aroundX, aroundY] = showPercent ? [40, 18] : [2, 2];
            const [flat, thick] = is3d ? [0.5, 0.2] : [1, 0]; // height and thickness, for a width of 1
            const rx = Math.max(0, Math.min(area.width / 2 - aroundX, (area.height - aroundY * 2) / (flat * 2 + thick)));
            const depth = rx * thick;
            const pie = { x: area.x + area.width / 2, y: area.y + (area.height - depth) / 2, rx, ry: rx * flat };
            const hole = donut ? HOLE : 0;
            const top = (i) => (0, shapes_1.slicePath)(pie, slices[i].from, slices[i].to, hole);
            const border = { stroke: slices.length > 1 ? theme.white : 'none', strokeWidth: 1.5, strokeLinejoin: 'round' };
            const sliceAt = (px, py) => {
                const dx = (px - pie.x) / pie.rx;
                const dy = (py - pie.y) / pie.ry;
                const distance = Math.hypot(dx, dy);
                if (!(distance <= 1) || distance < hole)
                    return -1;
                let angle = Math.atan2(dy, dx);
                if (angle < -Math.PI / 2)
                    angle += Math.PI * 2;
                const index = slices.findIndex((s) => angle < s.to);
                return index < 0 ? slices.length - 1 : index;
            };
            return {
                series: 1,
                count: () => slices.length,
                marks: ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [is3d && slices.map((s, i) => {
                            const wall = (0, shapes_1.wallPath)(pie, s.from, s.to, depth);
                            return wall && ((0, jsx_runtime_1.jsxs)("g", { ...border, children: [(0, jsx_runtime_1.jsx)("path", { d: wall, fill: s.color }), (0, jsx_runtime_1.jsx)("path", { d: wall, fill: theme.black, fillOpacity: 0.4 })] }, i));
                        }), slices.map((s, i) => (0, jsx_runtime_1.jsx)("path", { d: top(i), fill: s.color, ...border }, i)), showPercent && ((0, jsx_runtime_1.jsx)("g", { fill: theme.black, children: slices.map((s, i) => {
                                if (s.share < MIN_LABEL)
                                    return null;
                                const middle = (s.from + s.to) / 2;
                                const [cos, sin] = [Math.cos(middle), Math.sin(middle)];
                                return ((0, jsx_runtime_1.jsx)("text", { style: (0, layout_1.textStyle)(kit.theme), x: pie.x + (pie.rx + 7) * cos, y: pie.y + (pie.ry + 9) * sin + 4 + (sin > 0 ? depth * sin : 0), textAnchor: Math.abs(cos) < 0.2 ? 'middle' : cos > 0 ? 'start' : 'end', children: (0, values_1.formatShare)(s.share) }, i));
                            }) }))] })),
                pick: (px, py) => {
                    let index = sliceAt(px, py);
                    // on the side of the pie: the slice over it
                    for (let up = 2; index < 0 && py > pie.y && up <= depth + 1; up += 2)
                        index = sliceAt(px, py - up);
                    return index < 0 ? null : { index, series: 0 };
                },
                tip: ({ index }) => {
                    const s = slices[index];
                    const middle = (s.from + s.to) / 2;
                    return {
                        x: pie.x + pie.rx * 0.7 * Math.cos(middle),
                        y: pie.y + pie.ry * 0.7 * Math.sin(middle),
                        active: 0,
                        rows: [{ label: s.name, color: s.color, value: `${formatValue(s.value)} (${(0, values_1.formatShare)(s.share)})` }],
                    };
                },
                highlight: ({ index }) => (0, jsx_runtime_1.jsx)("path", { d: top(index), fill: "none", stroke: theme.black, strokeWidth: 1.5, strokeLinejoin: "round" }),
                target: ({ index }) => {
                    const { name, value, share, rows } = slices[index];
                    return { name, value, share, rows };
                },
            };
        };
    }, [slices, donut, effect3d, showPercent, formatValue, theme]);
    const items = (0, react_1.useMemo)(() => (legend ? slices.map((s) => ({ label: s.name, color: s.color })) : []), [legend, slices]);
    return ((0, jsx_runtime_1.jsx)(ChartFrame_1.ChartFrame, { ...rest, ref: ref, draw: draw, items: items, legendSide: "right", noData: labels?.noData ?? ChartFrame_1.LABELS.noData, onPress: onPointClick }));
}
/** Parts of a whole, with a few slices. */
exports.PieChart = (0, react_1.forwardRef)(PieChartInner);
