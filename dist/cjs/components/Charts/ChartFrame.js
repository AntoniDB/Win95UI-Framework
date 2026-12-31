"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChartFrame = exports.LABELS = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const utils_1 = require("../../utils");
const theme_1 = require("../../theme");
const exportSvg_1 = require("../../internal/exportSvg");
const measureText_1 = require("../../internal/measureText");
const Charts_styles_1 = require("./Charts.styles");
const layout_1 = require("./layout");
exports.LABELS = { noData: 'No data', others: 'Others' };
const BORDER = 2;
const PADDING = 8;
function ChartFrameInner({ title, height = 240, width, noData, draw, items, legendSide = 'bottom', onPress, className, style, onKeyDown, onBlur, ...rest }, ref) {
    const theme = (0, theme_1.useTheme)();
    const rootRef = (0, react_1.useRef)(null);
    const contentRef = (0, react_1.useRef)(null);
    const [measured, setMeasured] = (0, react_1.useState)(0);
    // null until mounted: text can only be measured in the browser
    const [measure, setMeasure] = (0, react_1.useState)(null);
    const [active, setActive] = (0, react_1.useState)(null);
    /** only what is reached with the keyboard is read aloud */
    const [isSpoken, setSpoken] = (0, react_1.useState)(false);
    const { typography } = theme;
    (0, react_1.useEffect)(() => {
        let alive = true;
        const update = () => alive && setMeasure(() => (0, measureText_1.createMeasure)(typography, 'sm'));
        update();
        // widths change once a web font arrives
        if (document.fonts && document.fonts.status !== 'loaded')
            document.fonts.ready.then(update);
        return () => {
            alive = false;
        };
    }, [typography]);
    (0, react_1.useEffect)(() => {
        const root = rootRef.current;
        if (!root || width !== undefined)
            return;
        const update = () => setMeasured(root.clientWidth);
        update();
        if (typeof ResizeObserver === 'undefined')
            return;
        const observer = new ResizeObserver(update);
        observer.observe(root);
        return () => observer.disconnect();
    }, [width]);
    const w = Math.max(0, (width ?? measured) - BORDER * 2);
    const h = Math.max(0, height - BORDER * 2);
    const drawing = (0, react_1.useMemo)(() => {
        if (!measure || !w || !h || !draw)
            return null;
        const kit = { theme, measure };
        const top = title ? 26 : PADDING;
        const area = { x: PADDING, y: top, width: Math.max(0, w - PADDING * 2), height: Math.max(0, h - top - PADDING) };
        const { rest: free, legend } = items.length ? (0, layout_1.layoutLegend)(items, legendSide, area, kit) : { rest: area, legend: null };
        return { ...draw(free, kit), legend };
    }, [measure, w, h, draw, items, legendSide, theme, title]);
    (0, react_1.useImperativeHandle)(ref, () => ({
        toSvg: () => contentRef.current && drawing ? (0, exportSvg_1.exportSvg)(contentRef.current, { x: 0, y: 0, width: w, height: h }, theme.colors.white, 0) : '',
    }), [drawing, w, h, theme]);
    // the data can have changed under the pointer
    const current = active && drawing && active.series < drawing.series && active.index < drawing.count(active.series) ? active : null;
    const tip = current && drawing.tip(current);
    const point = (e) => {
        const box = e.currentTarget.getBoundingClientRect();
        const next = drawing?.pick(e.clientX - box.left, e.clientY - box.top) ?? null;
        setSpoken(false);
        setActive((old) => (old && next && old.index === next.index && old.series === next.series ? old : next));
        return next;
    };
    const press = (at) => {
        const target = at.series < 0 ? null : drawing?.target(at);
        if (target)
            onPress?.(target);
    };
    const handleKeyDown = (e) => {
        onKeyDown?.(e);
        if (e.defaultPrevented || !drawing || e.ctrlKey || e.altKey || e.metaKey)
            return;
        const series = Math.max(0, current?.series ?? 0);
        const count = drawing.count(series);
        const go = (index) => {
            setSpoken(true);
            setActive({ series, index: Math.max(0, Math.min(count - 1, index)) });
        };
        const page = Math.max(1, Math.round(count / 10));
        const along = drawing.isVertical ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight'];
        const across = drawing.isVertical ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown'];
        if (e.key === 'Escape') {
            if (!current)
                return; // it is for the dialog
            setActive(null);
        }
        else if (e.key === 'Home')
            go(0);
        else if (e.key === 'End')
            go(count - 1);
        else if (e.key === 'PageUp')
            go((current?.index ?? 0) - page);
        else if (e.key === 'PageDown')
            go((current?.index ?? 0) + page);
        else if (e.key === 'Enter' || e.key === ' ') {
            if (!current || !onPress)
                return;
            press(current);
        }
        else if (along.includes(e.key) || (across.includes(e.key) && drawing.series === 1)) {
            const isBack = e.key === 'ArrowLeft' || e.key === 'ArrowUp';
            go(current ? current.index + (isBack ? -1 : 1) : 0);
        }
        else if (across.includes(e.key)) {
            if (!current)
                go(0);
            else {
                const by = e.key === across[0] ? -1 : 1;
                let next = series;
                // some series can be empty
                do
                    next = (next + by + drawing.series) % drawing.series;
                while (next !== series && !drawing.count(next));
                setSpoken(true);
                setActive({ series: next, index: drawing.jump?.({ index: current.index, series }, next) ?? current.index });
            }
        }
        else
            return;
        e.preventDefault();
    };
    const { colors } = theme;
    return ((0, jsx_runtime_1.jsxs)("div", { role: draw ? 'application' : 'img', "aria-roledescription": draw ? 'chart' : undefined, "aria-label": title, tabIndex: draw ? 0 : undefined, ...rest, ref: rootRef, className: (0, utils_1.cx)(Charts_styles_1.chartClasses.root, className), style: { height, width, minWidth: width, ...style }, onKeyDown: handleKeyDown, onBlur: (e) => {
            setActive(null);
            onBlur?.(e);
        }, children: [w > 0 && ((0, jsx_runtime_1.jsxs)("svg", { className: (0, utils_1.cx)(Charts_styles_1.chartClasses.svg, onPress && current && current.series >= 0 && Charts_styles_1.chartClasses.clickable), width: w, height: h, "aria-hidden": "true", onPointerMove: point, onPointerLeave: () => setActive(null), onClick: (e) => {
                    const at = point(e);
                    if (at)
                        press(at);
                }, children: [(0, jsx_runtime_1.jsxs)("g", { ref: contentRef, children: [title && ((0, jsx_runtime_1.jsx)("text", { x: w / 2, y: 18, textAnchor: "middle", fill: colors.black, style: (0, layout_1.textStyle)(theme, true), children: measure ? (0, layout_1.fitText)(title, (w - 16) * 0.84, (t) => measure(t, true)) : title })), drawing?.marks, drawing?.legend, !draw && ((0, jsx_runtime_1.jsx)("text", { x: w / 2, y: h / 2 + 4, textAnchor: "middle", fill: colors.darkGray, style: (0, layout_1.textStyle)(theme), children: noData }))] }), current && (0, jsx_runtime_1.jsx)("g", { pointerEvents: "none", children: drawing.highlight(current) })] })), tip && ((0, jsx_runtime_1.jsxs)("div", { className: Charts_styles_1.chartClasses.tip, "aria-hidden": "true", 
                // on the side with more room
                style: {
                    ...(tip.x < w / 2 ? { left: tip.x + 14 } : { right: w - tip.x + 14 }),
                    ...(tip.y < h / 2 ? { top: Math.max(0, tip.y) } : { bottom: Math.max(0, h - tip.y) }),
                }, children: [tip.title !== undefined && (0, jsx_runtime_1.jsx)("div", { className: Charts_styles_1.chartClasses.tipTitle, children: tip.title }), tip.rows.map((row, i) => ((0, jsx_runtime_1.jsxs)("div", { className: (0, utils_1.cx)(Charts_styles_1.chartClasses.tipRow, i === tip.active && tip.rows.length > 1 && Charts_styles_1.chartClasses.tipRowActive), children: [(0, jsx_runtime_1.jsx)("span", { className: Charts_styles_1.chartClasses.tipKey, style: { background: row.color } }), (0, jsx_runtime_1.jsx)("span", { children: row.label }), (0, jsx_runtime_1.jsx)("span", { className: Charts_styles_1.chartClasses.tipValue, children: row.value })] }, i)))] })), (0, jsx_runtime_1.jsx)("div", { className: Charts_styles_1.chartClasses.live, "aria-live": "polite", children: tip && isSpoken && spoken(tip) })] }));
}
function spoken({ title, rows, active }) {
    const texts = rows.map((row) => `${row.label}: ${row.value}`);
    // the active one goes first
    if (active > 0)
        texts.unshift(...texts.splice(active, 1));
    return [title, ...texts].filter(Boolean).join(', ');
}
exports.ChartFrame = (0, react_1.forwardRef)(ChartFrameInner);
