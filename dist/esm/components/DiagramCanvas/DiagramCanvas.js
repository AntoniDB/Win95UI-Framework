import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { cx } from '../../utils.js';
import { useTheme } from '../../theme/index.js';
import { startPointerDrag } from '../../internal/pointerDrag.js';
import { diagramClasses as c } from './DiagramCanvas.styles.js';
import { boundsOf, fit, nodeSize, route, rowCenter, zoomAt } from './geometry.js';
import { EdgeView, NodeView } from './parts.js';
const MINIMAP = { width: 160, height: 110 };
const KEY_STEP = 10;
const ARROWS = {
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
};
function createMeasure(family, size) {
    const context = document.createElement('canvas').getContext('2d');
    const cache = new Map();
    return (text, bold = false) => {
        if (!context)
            return text.length * 7; // no canvas (tests): a rough width will do
        const key = `${bold ? 'b' : 'n'}${text}`;
        let width = cache.get(key);
        if (width === undefined) {
            context.font = `${bold ? 'bold ' : ''}${size} ${family}`;
            width = context.measureText(text).width;
            cache.set(key, width);
        }
        return width;
    };
}
export const DiagramCanvas = forwardRef(function DiagramCanvas({ nodes, edges, onNodeMove, onNodeActivate, selectedId, onSelect, zoom: zoomProp, defaultZoom = 1, onZoomChange, pan: panProp, defaultPan, onPanChange, minimap = true, className, ...rest }, ref) {
    const theme = useTheme();
    const rootRef = useRef(null);
    const contentRef = useRef(null);
    const [viewport, setViewport] = useState({ width: 0, height: 0 });
    const [internal, setInternal] = useState({
        zoom: defaultZoom,
        pan: defaultPan ?? null,
    });
    const [internalSelected, setInternalSelected] = useState(null);
    const [moving, setMoving] = useState(null);
    // null until mounted: text can only be measured in the browser
    const [measure, setMeasure] = useState(null);
    const selected = selectedId !== undefined ? selectedId : internalSelected;
    const zoom = zoomProp ?? internal.zoom;
    const pan = panProp ?? internal.pan ?? { x: viewport.width / 2 / zoom, y: viewport.height / 2 / zoom };
    /* ---------- measuring ---------- */
    const { fontFamily, fontSize } = theme.typography;
    useEffect(() => {
        let alive = true;
        const update = () => alive && setMeasure(() => createMeasure(fontFamily, fontSize.md));
        update();
        // widths change once a web font arrives
        if (document.fonts && document.fonts.status !== 'loaded')
            document.fonts.ready.then(update);
        return () => {
            alive = false;
        };
    }, [fontFamily, fontSize.md]);
    useEffect(() => {
        const root = rootRef.current;
        if (!root)
            return;
        const update = () => setViewport({ width: root.clientWidth, height: root.clientHeight });
        update();
        if (typeof ResizeObserver === 'undefined')
            return;
        const observer = new ResizeObserver(update);
        observer.observe(root);
        return () => observer.disconnect();
    }, []);
    /* ---------- layout ---------- */
    const sizes = useMemo(() => {
        void measure; // new fonts, new sizes
        return new WeakMap();
    }, [measure]);
    const placed = useMemo(() => {
        const map = new Map();
        if (!measure)
            return map;
        for (const node of nodes) {
            let size = sizes.get(node);
            if (!size)
                sizes.set(node, (size = nodeSize(node, measure)));
            const [dx, dy] = moving?.id === node.id ? [moving.dx, moving.dy] : [0, 0];
            map.set(node.id, { node, rect: { x: node.x + dx, y: node.y + dy, ...size } });
        }
        return map;
    }, [nodes, measure, sizes, moving]);
    const lines = useMemo(() => edges.flatMap((edge) => {
        const from = placed.get(edge.from);
        const to = placed.get(edge.to);
        if (!from || !to)
            return [];
        const r = route(from.rect, rowCenter(from.node, from.rect.y, edge.fromRow), to.rect, rowCenter(to.node, to.rect.y, edge.toRow));
        return [{ edge, ...r }];
    }), [edges, placed]);
    const bounds = useMemo(() => boundsOf(Array.from(placed.values(), (p) => p.rect), lines.flatMap((l) => l.points)), [placed, lines]);
    const visible = {
        x: pan.x - viewport.width / 2 / zoom,
        y: pan.y - viewport.height / 2 / zoom,
        width: viewport.width / zoom,
        height: viewport.height / zoom,
    };
    // with everything in view the minimap is of no use, and it would cover part of the diagram
    const showMinimap = minimap &&
        bounds !== null &&
        (bounds.x < visible.x ||
            bounds.y < visible.y ||
            bounds.x + bounds.width > visible.x + visible.width ||
            bounds.y + bounds.height > visible.y + visible.height);
    /* ---------- view ---------- */
    // Always the latest view: several wheel events can arrive before the next render.
    const view = useRef({ zoom, pan });
    const latest = useRef({ onZoomChange, onPanChange, bounds });
    useEffect(() => {
        view.current = { zoom, pan };
        latest.current = { onZoomChange, onPanChange, bounds };
    });
    const [setView] = useState(() => (next) => {
        const old = view.current;
        view.current = next;
        setInternal(next);
        if (next.zoom !== old.zoom)
            latest.current.onZoomChange?.(next.zoom);
        if (next.pan.x !== old.pan.x || next.pan.y !== old.pan.y)
            latest.current.onPanChange?.(next.pan);
    });
    // not onWheel: React listens passively, and the page would scroll or zoom too
    useEffect(() => {
        const root = rootRef.current;
        if (!root)
            return;
        const onWheel = (e) => {
            e.preventDefault();
            const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? root.clientHeight : 1;
            let [dx, dy] = [e.deltaX * unit, e.deltaY * unit];
            const { zoom: z, pan: p } = view.current;
            if (e.ctrlKey || e.metaKey) {
                const box = root.getBoundingClientRect();
                // a pinch sends many small steps, a wheel few big ones
                const step = Math.max(-25, Math.min(25, dy));
                setView(zoomAt(view.current, z * Math.exp(-step / 100), e.clientX - box.left - box.width / 2, e.clientY - box.top - box.height / 2));
                return;
            }
            if (e.shiftKey && !dx)
                [dx, dy] = [dy, 0];
            setView({ zoom: z, pan: { x: p.x + dx / z, y: p.y + dy / z } });
        };
        root.addEventListener('wheel', onWheel, { passive: false });
        return () => root.removeEventListener('wheel', onWheel);
    }, [setView]);
    useImperativeHandle(ref, () => ({
        fitView: () => {
            const root = rootRef.current;
            if (!root?.clientWidth || !root.clientHeight)
                return;
            // measured here and not taken from `placed`, which is empty when a parent calls this on mount
            const m = createMeasure(fontFamily, fontSize.md);
            const all = latest.current.bounds ?? boundsOf(nodes.map((n) => ({ x: n.x, y: n.y, ...nodeSize(n, m) })));
            if (all)
                setView(fit(all, root.clientWidth, root.clientHeight));
        },
        toSvg: () => (contentRef.current && latest.current.bounds ? exportSvg(contentRef.current, latest.current.bounds, theme.colors.white) : ''),
    }), [nodes, theme, fontFamily, fontSize.md, setView]);
    /* ---------- interaction ---------- */
    const select = (id) => {
        if (id === selected)
            return;
        if (selectedId === undefined)
            setInternalSelected(id);
        onSelect?.(id);
    };
    const panFrom = (e) => {
        if (e.button !== 0 && e.button !== 1)
            return;
        const { zoom: z, pan: p } = view.current;
        startPointerDrag(e, {
            onMove: (dx, dy) => setView({ zoom: z, pan: { x: p.x - dx / z, y: p.y - dy / z } }),
            onEnd: (moved) => {
                if (!moved && e.button === 0)
                    actions.current.select(null);
            },
        });
    };
    // The handlers given to the nodes never change, so moving one does not draw the rest again.
    const actions = useRef({ select, onNodeMove, onNodeActivate, placed, viewport });
    useEffect(() => {
        actions.current = { select, onNodeMove, onNodeActivate, placed, viewport };
    });
    const [handlers] = useState(() => ({
        onPointerDown: (e, id) => {
            if (e.button !== 0)
                return;
            e.stopPropagation(); // the canvas would pan
            actions.current.select(id);
            if (!actions.current.onNodeMove)
                return;
            const z = view.current.zoom;
            let delta = { dx: 0, dy: 0 };
            startPointerDrag(e, {
                onMove: (dx, dy) => {
                    delta = { dx: Math.round(dx / z), dy: Math.round(dy / z) };
                    setMoving({ id, ...delta });
                },
                onEnd: (moved, cancelled) => {
                    setMoving(null);
                    const node = actions.current.placed.get(id)?.node;
                    if (moved && !cancelled && node && (delta.dx || delta.dy)) {
                        actions.current.onNodeMove?.(id, node.x + delta.dx, node.y + delta.dy);
                    }
                },
            });
        },
        onDoubleClick: (id) => actions.current.onNodeActivate?.(id),
        onKeyDown: (e, id) => {
            const arrow = ARROWS[e.key];
            const node = actions.current.placed.get(id)?.node;
            if (arrow && node && actions.current.onNodeMove) {
                const step = e.shiftKey ? 1 : KEY_STEP;
                actions.current.onNodeMove(id, node.x + arrow[0] * step, node.y + arrow[1] * step);
            }
            else if (e.key === 'Enter') {
                actions.current.select(id);
                actions.current.onNodeActivate?.(id);
            }
            else if (e.key === ' ')
                actions.current.select(id);
            else
                return;
            e.preventDefault();
        },
        // with the keyboard, focus can land on a node out of view
        onFocus: (e, id) => {
            const rect = actions.current.placed.get(id)?.rect;
            if (!rect || !e.currentTarget.matches(':focus-visible'))
                return;
            const { zoom: z, pan: p } = view.current;
            const { width, height } = actions.current.viewport;
            const center = { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
            if (Math.abs(center.x - p.x) * z > width / 2 || Math.abs(center.y - p.y) * z > height / 2) {
                setView({ zoom: z, pan: center });
            }
        },
    }));
    return (_jsxs("div", { ref: rootRef, role: "group", "aria-label": "Diagram", className: cx(c.root, className), ...rest, children: [_jsx("svg", { className: c.canvas, onPointerDown: panFrom, children: _jsxs("g", { ref: contentRef, transform: `translate(${viewport.width / 2} ${viewport.height / 2}) scale(${zoom}) translate(${-pan.x} ${-pan.y})`, children: [lines.map(({ edge, points, fromSide, toSide }) => (_jsx(EdgeView, { path: points.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(' '), fromX: points[0].x + fromSide * 10, fromY: points[0].y, toX: points[3].x + toSide * 10, toY: points[3].y, labelX: points[1].x, labelY: (points[1].y + points[2].y) / 2, label: edge.label, highlighted: selected !== null && (edge.from === selected || edge.to === selected), theme: theme }, edge.id))), Array.from(placed.values(), ({ node, rect }) => (_jsx(NodeView, { node: node, ...rect, selected: selected === node.id, theme: theme, handlers: handlers }, node.id)))] }) }), showMinimap && (_jsx(Minimap, { bounds: bounds, rects: Array.from(placed.values(), (p) => ({ id: p.node.id, ...p.rect })), selected: selected, visible: visible, colors: theme.colors, onPan: (point) => setView({ zoom: view.current.zoom, pan: point }) }))] }));
});
function Minimap({ bounds, rects, selected, visible, colors, onPan, }) {
    const scale = Math.min((MINIMAP.width - 12) / bounds.width, (MINIMAP.height - 12) / bounds.height, 0.2);
    // same centre in the minimap and in the diagram
    const cx0 = bounds.x + bounds.width / 2;
    const cy0 = bounds.y + bounds.height / 2;
    const toMap = (r) => ({
        x: (r.x - cx0) * scale + MINIMAP.width / 2,
        y: (r.y - cy0) * scale + MINIMAP.height / 2,
        width: Math.max(1, r.width * scale),
        height: Math.max(1, r.height * scale),
    });
    const onPointerDown = (e) => {
        if (e.button !== 0)
            return;
        const box = e.currentTarget.getBoundingClientRect();
        const go = (clientX, clientY) => onPan({
            x: (clientX - box.left - MINIMAP.width / 2) / scale + cx0,
            y: (clientY - box.top - MINIMAP.height / 2) / scale + cy0,
        });
        go(e.clientX, e.clientY);
        startPointerDrag(e, { onMove: (_dx, _dy, event) => go(event.clientX, event.clientY) });
    };
    return (_jsx("div", { className: c.minimap, "aria-hidden": "true", children: _jsxs("svg", { width: MINIMAP.width, height: MINIMAP.height, onPointerDown: onPointerDown, children: [_jsx("rect", { width: MINIMAP.width, height: MINIMAP.height, fill: colors.white }), rects.map((r) => (_jsx("rect", { ...toMap(r), fill: r.id === selected ? colors.navy : colors.gray }, r.id))), _jsx("rect", { ...toMap(visible), fill: "none", stroke: colors.black })] }) }));
}
function exportSvg(content, bounds, background) {
    const margin = 16;
    const x = Math.floor(bounds.x - margin);
    const y = Math.floor(bounds.y - margin);
    const width = Math.ceil(bounds.width + margin * 2);
    const height = Math.ceil(bounds.height + margin * 2);
    const copy = content.cloneNode(true);
    copy.removeAttribute('transform');
    copy.querySelectorAll('[data-screen-only]').forEach((el) => el.remove());
    copy.querySelectorAll('[tabindex]').forEach((el) => {
        ['class', 'role', 'tabindex', 'aria-label', 'aria-pressed'].forEach((name) => el.removeAttribute(name));
    });
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('width', String(width));
    svg.setAttribute('height', String(height));
    svg.setAttribute('viewBox', `${x} ${y} ${width} ${height}`);
    const back = document.createElementNS(ns, 'rect');
    Object.entries({ x, y, width, height, fill: background }).forEach(([k, v]) => back.setAttribute(k, String(v)));
    svg.append(back, copy);
    return new XMLSerializer().serializeToString(svg);
}
