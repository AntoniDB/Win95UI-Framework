import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { forwardRef, useMemo } from 'react';
import { useTheme } from '../../theme/index.js';
import { ChartFrame, LABELS } from './ChartFrame.js';
import { textStyle } from './layout.js';
import { chartColors, slicePath, wallPath } from './shapes.js';
import { field, formatCategory, formatNumber, formatShare, toNumber } from './values.js';
const HOLE = 0.55;
/** a slice under this share has no room for its percentage */
const MIN_LABEL = 0.045;
function PieChartInner({ data, name: nameKey, value: valueKey, donut = false, effect3d = false, maxSlices = 8, showPercent = true, formatValue = formatNumber, colors = chartColors, legend = true, labels, onPointClick, ...rest }, ref) {
    const { colors: theme } = useTheme();
    const others = labels?.others ?? LABELS.others;
    const slices = useMemo(() => {
        // zero, NULL and negative values have no slice
        const all = data.flatMap((row) => {
            const value = toNumber(field(row, valueKey));
            return value && value > 0 ? [{ name: formatCategory(field(row, nameKey)), value, rows: [row] }] : [];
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
    const draw = useMemo(() => {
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
            const top = (i) => slicePath(pie, slices[i].from, slices[i].to, hole);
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
                marks: (_jsxs(_Fragment, { children: [is3d && slices.map((s, i) => {
                            const wall = wallPath(pie, s.from, s.to, depth);
                            return wall && (_jsxs("g", { ...border, children: [_jsx("path", { d: wall, fill: s.color }), _jsx("path", { d: wall, fill: theme.black, fillOpacity: 0.4 })] }, i));
                        }), slices.map((s, i) => _jsx("path", { d: top(i), fill: s.color, ...border }, i)), showPercent && (_jsx("g", { fill: theme.black, children: slices.map((s, i) => {
                                if (s.share < MIN_LABEL)
                                    return null;
                                const middle = (s.from + s.to) / 2;
                                const [cos, sin] = [Math.cos(middle), Math.sin(middle)];
                                return (_jsx("text", { style: textStyle(kit.theme), x: pie.x + (pie.rx + 7) * cos, y: pie.y + (pie.ry + 9) * sin + 4 + (sin > 0 ? depth * sin : 0), textAnchor: Math.abs(cos) < 0.2 ? 'middle' : cos > 0 ? 'start' : 'end', children: formatShare(s.share) }, i));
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
                        rows: [{ label: s.name, color: s.color, value: `${formatValue(s.value)} (${formatShare(s.share)})` }],
                    };
                },
                highlight: ({ index }) => _jsx("path", { d: top(index), fill: "none", stroke: theme.black, strokeWidth: 1.5, strokeLinejoin: "round" }),
                target: ({ index }) => {
                    const { name, value, share, rows } = slices[index];
                    return { name, value, share, rows };
                },
            };
        };
    }, [slices, donut, effect3d, showPercent, formatValue, theme]);
    const items = useMemo(() => (legend ? slices.map((s) => ({ label: s.name, color: s.color })) : []), [legend, slices]);
    return (_jsx(ChartFrame, { ...rest, ref: ref, draw: draw, items: items, legendSide: "right", noData: labels?.noData ?? LABELS.noData, onPress: onPointClick }));
}
/** Parts of a whole, with a few slices. */
export const PieChart = forwardRef(PieChartInner);
