"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SplitPane = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const utils_1 = require("../../utils");
const useMergedRef_1 = require("../../internal/useMergedRef");
const resize_1 = require("./resize");
const SplitPane_styles_1 = require("./SplitPane.styles");
const STEP = 2;
const BIG_STEP = 10;
exports.SplitPane = (0, react_1.forwardRef)(function SplitPane({ direction = 'horizontal', sizes: sizesProp, defaultSizes, onSizesChange, minSizes, collapsible = false, dividerLabel = 'Resize panes', className, children, ...rest }, ref) {
    const panes = react_1.Children.toArray(children);
    const count = panes.length;
    const horizontal = direction === 'horizontal';
    const [internal, setInternal] = (0, react_1.useState)(defaultSizes);
    const sizes = (0, resize_1.normalizeSizes)(sizesProp ?? internal, count);
    const [available, setAvailable] = (0, react_1.useState)(0);
    const rootRef = (0, react_1.useRef)(null);
    const setRoot = (0, useMergedRef_1.useMergedRef)(ref, rootRef);
    const baseId = (0, react_1.useId)();
    const drag = (0, react_1.useRef)(null);
    const lastOpen = (0, react_1.useRef)({});
    const paneElements = () => Array.from(rootRef.current?.children ?? []).filter((el) => el.classList.contains(SplitPane_styles_1.splitPaneClasses.pane));
    /** real pane sizes in px: they differ from `sizes` while a minimum is being enforced */
    const measure = () => paneElements().map((el) => el.getBoundingClientRect()[horizontal ? 'width' : 'height']);
    (0, react_1.useEffect)(() => {
        const root = rootRef.current;
        if (!root)
            return;
        const update = () => setAvailable(measure().reduce((a, b) => a + b, 0));
        update();
        if (typeof ResizeObserver === 'undefined')
            return;
        const observer = new ResizeObserver(update);
        observer.observe(root);
        return () => observer.disconnect();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [horizontal, count]);
    const canCollapse = panes.map((_, i) => (Array.isArray(collapsible) ? !!collapsible[i] : collapsible));
    const limitsFor = (space) => ({
        min: panes.map((_, i) => (space > 0 ? ((minSizes?.[i] ?? 0) * 100) / space : 0)),
        collapsible: canCollapse,
    });
    const limits = limitsFor(available);
    /** `from` holds the sizes to come back to if a pane ends up collapsed */
    const commit = (next, from) => {
        next.forEach((size, i) => {
            if (size === 0 && from[i] > 0)
                lastOpen.current[i] = from[i];
        });
        if (next === from || next.every((size, i) => size === sizes[i]))
            return;
        if (sizesProp === undefined)
            setInternal(next);
        onSizesChange?.(next);
    };
    /** current sizes as laid out, so a move starts exactly where the divider is */
    const currentSizes = () => {
        const px = measure();
        return px.reduce((a, b) => a + b, 0) > 0 ? (0, resize_1.normalizeSizes)(px, count) : sizes;
    };
    const toggle = (index) => {
        const pane = (0, resize_1.toggleTarget)(sizes, index, canCollapse);
        if (pane < 0)
            return;
        const pair = sizes[index] + sizes[index + 1];
        const current = currentSizes();
        commit((0, resize_1.togglePane)(current, index, pane, lastOpen.current[pane] ?? pair / 2, limits), current);
    };
    const onPointerDown = (index) => (e) => {
        if (e.button !== 0)
            return;
        const space = measure().reduce((a, b) => a + b, 0);
        if (!space)
            return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { index, start: horizontal ? e.clientX : e.clientY, space, sizes: currentSizes() };
    };
    const onPointerMove = (e) => {
        const d = drag.current;
        if (!d)
            return;
        const delta = (((horizontal ? e.clientX : e.clientY) - d.start) * 100) / d.space;
        if (delta === 0)
            return;
        commit((0, resize_1.moveDivider)(d.sizes, d.index, d.sizes[d.index] + delta, limitsFor(d.space)), d.sizes);
    };
    const endDrag = () => {
        drag.current = null;
    };
    const onKeyDown = (index) => (e) => {
        const current = currentSizes();
        const step = e.shiftKey ? BIG_STEP : STEP;
        const total = current[index] + current[index + 1];
        let next;
        if (e.key === (horizontal ? 'ArrowLeft' : 'ArrowUp'))
            next = (0, resize_1.stepDivider)(current, index, -step, limits);
        else if (e.key === (horizontal ? 'ArrowRight' : 'ArrowDown'))
            next = (0, resize_1.stepDivider)(current, index, step, limits);
        else if (e.key === 'Home')
            next = (0, resize_1.moveDivider)(current, index, limits.min[index], limits);
        else if (e.key === 'End')
            next = (0, resize_1.moveDivider)(current, index, total - limits.min[index + 1], limits);
        else if (e.key === 'Enter') {
            e.preventDefault();
            toggle(index);
            return;
        }
        else
            return;
        e.preventDefault();
        commit(next, current);
    };
    const paneStyle = (i) => ({
        flex: `${sizes[i]} 1 0px`,
        [horizontal ? 'minWidth' : 'minHeight']: sizes[i] === 0 ? 0 : minSizes?.[i] ?? 0,
    });
    return ((0, jsx_runtime_1.jsx)("div", { ref: setRoot, className: (0, utils_1.cx)(SplitPane_styles_1.splitPaneClasses.root, horizontal ? SplitPane_styles_1.splitPaneClasses.horizontal : SplitPane_styles_1.splitPaneClasses.vertical, className), ...rest, children: panes.map((pane, i) => ((0, jsx_runtime_1.jsxs)(react_1.Fragment, { children: [i > 0 && ((0, jsx_runtime_1.jsx)("div", { role: "separator", tabIndex: 0, "aria-label": dividerLabel, "aria-orientation": horizontal ? 'vertical' : 'horizontal', "aria-controls": `${baseId}-pane-${i - 1}`, "aria-valuenow": Math.round(sizes[i - 1]), "aria-valuemin": canCollapse[i - 1] ? 0 : Math.round(limits.min[i - 1]), "aria-valuemax": Math.round(sizes[i - 1] + sizes[i] - (canCollapse[i] ? 0 : limits.min[i])), className: SplitPane_styles_1.splitPaneClasses.divider, onPointerDown: onPointerDown(i - 1), onPointerMove: onPointerMove, onPointerUp: endDrag, onPointerCancel: endDrag, onLostPointerCapture: endDrag, onDoubleClick: () => toggle(i - 1), onKeyDown: onKeyDown(i - 1) })), (0, jsx_runtime_1.jsx)("div", { id: `${baseId}-pane-${i}`, className: (0, utils_1.cx)(SplitPane_styles_1.splitPaneClasses.pane, sizes[i] === 0 && SplitPane_styles_1.splitPaneClasses.paneCollapsed), style: paneStyle(i), children: pane })] }, (0, react_1.isValidElement)(pane) && pane.key !== null ? pane.key : i))) }));
});
