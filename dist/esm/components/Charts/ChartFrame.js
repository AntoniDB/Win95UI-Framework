import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { cx } from '../../utils.js';
import { useTheme } from '../../theme/index.js';
import { exportSvg } from '../../internal/exportSvg.js';
import { createMeasure } from '../../internal/measureText.js';
import { chartClasses as c } from './Charts.styles.js';
import { fitText, layoutLegend, textStyle } from './layout.js';
export const LABELS = { noData: 'No data', others: 'Others' };
const BORDER = 2;
const PADDING = 8;
function ChartFrameInner({ title, height = 240, width, noData, draw, items, legendSide = 'bottom', onPress, className, style, onKeyDown, onBlur, ...rest }, ref) {
    const theme = useTheme();
    const rootRef = useRef(null);
    const contentRef = useRef(null);
    const [measured, setMeasured] = useState(0);
    // null until mounted: text can only be measured in the browser
    const [measure, setMeasure] = useState(null);
    const [active, setActive] = useState(null);
    /** only what is reached with the keyboard is read aloud */
    const [isSpoken, setSpoken] = useState(false);
    const { typography } = theme;
    useEffect(() => {
        let alive = true;
        const update = () => alive && setMeasure(() => createMeasure(typography, 'sm'));
        update();
        // widths change once a web font arrives
        if (document.fonts && document.fonts.status !== 'loaded')
            document.fonts.ready.then(update);
        return () => {
            alive = false;
        };
    }, [typography]);
    useEffect(() => {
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
    const drawing = useMemo(() => {
        if (!measure || !w || !h || !draw)
            return null;
        const kit = { theme, measure };
        const top = title ? 26 : PADDING;
        const area = { x: PADDING, y: top, width: Math.max(0, w - PADDING * 2), height: Math.max(0, h - top - PADDING) };
        const { rest: free, legend } = items.length ? layoutLegend(items, legendSide, area, kit) : { rest: area, legend: null };
        return { ...draw(free, kit), legend };
    }, [measure, w, h, draw, items, legendSide, theme, title]);
    useImperativeHandle(ref, () => ({
        toSvg: () => contentRef.current && drawing ? exportSvg(contentRef.current, { x: 0, y: 0, width: w, height: h }, theme.colors.white, 0) : '',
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
    return (_jsxs("div", { role: draw ? 'application' : 'img', "aria-roledescription": draw ? 'chart' : undefined, "aria-label": title, tabIndex: draw ? 0 : undefined, ...rest, ref: rootRef, className: cx(c.root, className), style: { height, width, minWidth: width, ...style }, onKeyDown: handleKeyDown, onBlur: (e) => {
            setActive(null);
            onBlur?.(e);
        }, children: [w > 0 && (_jsxs("svg", { className: cx(c.svg, onPress && current && current.series >= 0 && c.clickable), width: w, height: h, "aria-hidden": "true", onPointerMove: point, onPointerLeave: () => setActive(null), onClick: (e) => {
                    const at = point(e);
                    if (at)
                        press(at);
                }, children: [_jsxs("g", { ref: contentRef, children: [title && (_jsx("text", { x: w / 2, y: 18, textAnchor: "middle", fill: colors.black, style: textStyle(theme, true), children: measure ? fitText(title, (w - 16) * 0.84, (t) => measure(t, true)) : title })), drawing?.marks, drawing?.legend, !draw && (_jsx("text", { x: w / 2, y: h / 2 + 4, textAnchor: "middle", fill: colors.darkGray, style: textStyle(theme), children: noData }))] }), current && _jsx("g", { pointerEvents: "none", children: drawing.highlight(current) })] })), tip && (_jsxs("div", { className: c.tip, "aria-hidden": "true", 
                // on the side with more room
                style: {
                    ...(tip.x < w / 2 ? { left: tip.x + 14 } : { right: w - tip.x + 14 }),
                    ...(tip.y < h / 2 ? { top: Math.max(0, tip.y) } : { bottom: Math.max(0, h - tip.y) }),
                }, children: [tip.title !== undefined && _jsx("div", { className: c.tipTitle, children: tip.title }), tip.rows.map((row, i) => (_jsxs("div", { className: cx(c.tipRow, i === tip.active && tip.rows.length > 1 && c.tipRowActive), children: [_jsx("span", { className: c.tipKey, style: { background: row.color } }), _jsx("span", { children: row.label }), _jsx("span", { className: c.tipValue, children: row.value })] }, i)))] })), _jsx("div", { className: c.live, "aria-live": "polite", children: tip && isSpoken && spoken(tip) })] }));
}
function spoken({ title, rows, active }) {
    const texts = rows.map((row) => `${row.label}: ${row.value}`);
    // the active one goes first
    if (active > 0)
        texts.unshift(...texts.splice(active, 1));
    return [title, ...texts].filter(Boolean).join(', ');
}
export const ChartFrame = forwardRef(ChartFrameInner);
