import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { forwardRef, useMemo } from 'react';
import { ChartFrame, LABELS } from './ChartFrame.js';
import { Axes, layoutPlot } from './layout.js';
import { extent, nearest, numberTicks, timeTicks, withZero } from './scale.js';
import { chartColors, linePath, markPath, thin } from './shapes.js';
import { axisFormat, field, formatCategory, formatNumber, formatPlain, formatTime, toNumber, toTime } from './values.js';
/** room at both ends of an axis of numbers or dates, for the marks */
const INSET = 6;
function LineChartInner({ data, x: xKey, series, area: isArea = false, stacked = false, xType, formatX, formatValue, colors = chartColors, legend = series.length > 1, labels, onPointClick, ...rest }, ref) {
    const names = useMemo(() => series.map((s, i) => ({ label: s.label ?? s.key, color: s.color ?? colors[i % colors.length], mark: i, isLine: true })), [series, colors]);
    const draw = useMemo(() => {
        const isFilled = isArea || stacked;
        const raw = data.map((row) => field(row, xKey));
        const known = raw.filter((v) => v !== null && v !== undefined);
        const type = xType ??
            (!known.length ? 'category'
                : known.every((v) => v instanceof Date) ? 'date'
                    : known.every((v) => typeof v === 'number' || typeof v === 'bigint') ? 'number'
                        : 'category');
        // the rows that have a place in the axis, from left to right
        let order = data.map((_, i) => i);
        let places = order;
        if (type !== 'category') {
            const parsed = raw.map(type === 'date' ? toTime : toNumber);
            order = order.filter((i) => parsed[i] !== null).sort((a, b) => parsed[a] - parsed[b]);
            places = order.map((i) => parsed[i]);
        }
        const values = series.map((s) => order.map((i) => toNumber(field(data[i], s.key))));
        if (!values.some((list) => list.some((v) => v !== null)))
            return null;
        // stacked, what is missing counts as zero: if not, everything above would fall
        const total = order.map(() => 0);
        const bases = values.map((list) => list.map((v, i) => {
            const base = total[i];
            if (stacked)
                total[i] += v ?? 0;
            return base;
        }));
        const heights = values.map((list, s) => list.map((v, i) => (stacked ? bases[s][i] + (v ?? 0) : v)));
        const limits = extent(function* () { for (const list of heights)
            yield* list; }());
        const [lo, hi] = isFilled ? [Math.min(0, limits[0]), Math.max(0, limits[1])] : withZero(limits);
        const isWhole = values.every((list) => list.every((v) => v === null || Number.isInteger(v)));
        const nameOf = (i) => {
            if (type === 'category')
                return (formatX ?? formatCategory)(raw[order[i]]);
            if (formatX)
                return formatX(type === 'date' ? new Date(places[i]) : places[i]);
            return type === 'date' ? formatTime(places[i]) : formatPlain(places[i]);
        };
        return (area, kit) => {
            const ticks = numberTicks(lo, hi, area.height / 45, isWhole);
            const tickTexts = ticks.at.map(formatValue ? (v) => formatValue(v) : axisFormat(ticks.at));
            const isBand = type === 'category';
            const [first, last] = [places[0], places[places.length - 1]];
            let xTicks;
            let xTexts;
            if (isBand) {
                xTicks = places;
                xTexts = places.map((_, i) => nameOf(i));
            }
            else if (type === 'date') {
                const time = timeTicks(first, last, Math.max(3, area.width / 85));
                // with a single date, or very few hours, there may be no round one
                xTicks = time.at.length ? time.at : [first];
                xTexts = xTicks.map((t) => (formatX ? formatX(new Date(t)) : time.at.length ? time.format(t) : formatTime(t)));
            }
            else {
                xTicks = first === last ? [first] : numberTicks(first, last, Math.max(3, area.width / 80)).at.filter((v) => v >= first && v <= last);
                xTexts = xTicks.map(formatX ? (v) => formatX(v) : axisFormat(xTicks, formatPlain));
            }
            const plot = layoutPlot(area, kit, tickTexts, xTexts, isBand ? 'bottom' : null);
            const slot = plot.width / places.length;
            const span = last - first;
            const xOf = (v) => isBand ? plot.x + slot * (v + 0.5)
                : span ? plot.x + INSET + ((v - first) / span) * (plot.width - INSET * 2)
                    : plot.x + plot.width / 2;
            const yOf = (v) => plot.y + ((ticks.hi - v) / (ticks.hi - ticks.lo)) * plot.height;
            const xs = places.map(xOf);
            const isDense = places.length > plot.width;
            const hasMarks = places.length < 2 || plot.width / places.length >= 14;
            const lines = heights.map((list, s) => {
                const pieces = [];
                let piece = null;
                list.forEach((v, i) => {
                    if (v === null)
                        piece = null;
                    else {
                        if (!piece)
                            pieces.push((piece = []));
                        piece.push({ x: xs[i], y: yOf(v), base: yOf(bases[s][i]) });
                    }
                });
                // stacked, the bottom needs the same points as the top
                const drawn = pieces.map((p) => (stacked ? p : thin(p)));
                let marks = '';
                // a value between two gaps has no line
                for (const p of pieces)
                    if (hasMarks || p.length === 1)
                        for (const { x, y } of p)
                            marks += markPath(s, x, y, 3.5);
                return {
                    line: drawn.map(linePath).join(''),
                    fill: isFilled
                        ? drawn.filter((p) => p.length > 1).map((p) => `${linePath(p)}L${linePath([...p].reverse().map(({ x, base }) => ({ x, y: base }))).slice(1)}z`).join('')
                        : '',
                    marks,
                };
            });
            const { colors: theme } = kit.theme;
            return {
                series: series.length,
                count: () => places.length,
                marks: (_jsxs(_Fragment, { children: [_jsx(Axes, { plot: plot, kit: kit, left: ticks.at.map((v, i) => ({ at: yOf(v), text: tickTexts[i] })), bottom: xTicks.map((v, i) => ({ at: xOf(v), text: xTexts[i] })), grid: isBand ? ['left'] : ['left', 'bottom'], zero: ticks.lo < 0 && ticks.hi > 0 ? { y: yOf(0) } : undefined }), isFilled && lines.map((l, i) => _jsx("path", { d: l.fill, fill: names[i].color, fillOpacity: stacked ? 0.45 : 0.15 }, series[i].key)), lines.map((l, i) => (_jsx("path", { d: l.line, fill: "none", stroke: names[i].color, strokeWidth: isDense ? 1 : 2, strokeLinejoin: "round" }, series[i].key))), lines.map((l, i) => l.marks && _jsx("path", { d: l.marks, fill: names[i].color, stroke: theme.white }, series[i].key))] })),
                pick: (px, py) => {
                    if (px < plot.x - 8 || px > plot.x + plot.width + 8 || py < plot.y - 6 || py > plot.y + plot.height + 6)
                        return null;
                    const index = nearest(xs, px);
                    let closest = -1;
                    let distance = Infinity;
                    heights.forEach((list, s) => {
                        const v = list[index];
                        if (v === null || values[s][index] === null)
                            return;
                        const d = Math.abs(yOf(v) - py);
                        if (d < distance)
                            [closest, distance] = [s, d];
                    });
                    return { index, series: closest };
                },
                tip: ({ index, series: active }) => {
                    const v = active < 0 ? null : heights[active][index];
                    return {
                        x: xs[index],
                        y: v === null ? plot.y : yOf(v),
                        title: nameOf(index),
                        active,
                        rows: names.map(({ label, color }, s) => {
                            const value = values[s][index];
                            return { label, color, value: value === null ? 'NULL' : (formatValue ?? formatNumber)(value) };
                        }),
                    };
                },
                highlight: ({ index, series: active }) => (_jsxs(_Fragment, { children: [_jsx("path", { d: `M${Math.round(xs[index]) + 0.5} ${plot.y}v${plot.height}`, stroke: theme.gray }), heights.map((list, s) => list[index] === null || values[s][index] === null ? null : (_jsx("path", { d: markPath(s, xs[index], yOf(list[index]), s === active ? 5.5 : 4), fill: names[s].color, stroke: s === active ? theme.black : theme.white }, series[s].key)))] })),
                target: ({ index, series: s }) => {
                    const value = values[s][index];
                    return value === null ? null : { row: data[order[index]], index: order[index], key: series[s].key, value };
                },
            };
        };
    }, [data, xKey, series, names, isArea, stacked, xType, formatX, formatValue]);
    const items = useMemo(() => (legend ? names : []), [legend, names]);
    return _jsx(ChartFrame, { ...rest, ref: ref, draw: draw, items: items, noData: labels?.noData ?? LABELS.noData, onPress: onPointClick });
}
/** Lines or areas over names, numbers or dates. */
export const LineChart = forwardRef(LineChartInner);
