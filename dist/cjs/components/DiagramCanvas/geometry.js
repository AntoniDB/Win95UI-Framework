"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.clampZoom = exports.MAX_ZOOM = exports.MIN_ZOOM = exports.STUB = exports.ICON_WIDTH = exports.FRAME = exports.ROW_HEIGHT = exports.TITLE_HEIGHT = void 0;
exports.nodeSize = nodeSize;
exports.rowCenter = rowCenter;
exports.route = route;
exports.labelPoint = labelPoint;
exports.boundsOf = boundsOf;
exports.fit = fit;
exports.zoomAt = zoomAt;
exports.TITLE_HEIGHT = 22;
exports.ROW_HEIGHT = 18;
/** window frame around the title and the rows */
exports.FRAME = 3;
exports.ICON_WIDTH = 20;
const TYPE_GAP = 16;
const MIN_WIDTH = 120;
/** straight stretch between a table and the first turn of a line */
exports.STUB = 22;
exports.MIN_ZOOM = 0.05;
exports.MAX_ZOOM = 4;
function nodeSize(node, measure) {
    let content = measure(node.title, true) + 12;
    for (const row of node.rows) {
        const type = row.type ? measure(row.type) + TYPE_GAP : 0;
        content = Math.max(content, exports.ICON_WIDTH + measure(row.label, row.pk) + type + 8);
    }
    return {
        width: Math.ceil(Math.max(MIN_WIDTH, content + exports.FRAME * 2)),
        height: exports.TITLE_HEIGHT + node.rows.length * exports.ROW_HEIGHT + exports.FRAME * 2,
    };
}
/** Height of the middle of a row; the title's if the row does not exist. */
function rowCenter(node, y, rowId) {
    const index = node.rows.findIndex((r) => r.id === rowId);
    return index < 0
        ? y + exports.FRAME + exports.TITLE_HEIGHT / 2
        : y + exports.FRAME + exports.TITLE_HEIGHT + index * exports.ROW_HEIGHT + exports.ROW_HEIGHT / 2;
}
/** Right-angled line between a row of `a` and a row of `b`, leaving by the sides that face each other. */
function route(a, ay, b, by) {
    const aRight = a.x + a.width;
    const bRight = b.x + b.width;
    let fromSide;
    let toSide;
    let turn;
    if (b.x - aRight >= exports.STUB * 2) {
        [fromSide, toSide, turn] = [1, -1, (aRight + b.x) / 2];
    }
    else if (a.x - bRight >= exports.STUB * 2) {
        [fromSide, toSide, turn] = [-1, 1, (a.x + bRight) / 2];
    }
    else if (Math.abs(aRight - bRight) <= Math.abs(a.x - b.x)) {
        // one above the other (or the same table): go around by the side where they are most aligned
        [fromSide, toSide, turn] = [1, 1, Math.max(aRight, bRight) + exports.STUB];
    }
    else {
        [fromSide, toSide, turn] = [-1, -1, Math.min(a.x, b.x) - exports.STUB];
    }
    return {
        fromSide,
        toSide,
        points: [
            { x: fromSide === 1 ? aRight : a.x, y: ay },
            { x: turn, y: ay },
            { x: turn, y: by },
            { x: toSide === 1 ? bRight : b.x, y: by },
        ],
    };
}
/** Where the label of a line goes: the middle of its longest vertical stretch, or else of the line. */
function labelPoint(points) {
    let best = { length: -1, x: 0, y: 0 };
    for (let i = 1; i < points.length; i++) {
        const [p, q] = [points[i - 1], points[i]];
        const length = p.x === q.x ? Math.abs(p.y - q.y) : 0;
        if (length > best.length)
            best = { length, x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
    }
    return { x: best.x, y: best.y };
}
function boundsOf(rects, points = []) {
    if (!rects.length && !points.length)
        return null;
    let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const r of [...rects, ...points.map((p) => ({ ...p, width: 0, height: 0 }))]) {
        left = Math.min(left, r.x);
        top = Math.min(top, r.y);
        right = Math.max(right, r.x + r.width);
        bottom = Math.max(bottom, r.y + r.height);
    }
    return { x: left, y: top, width: right - left, height: bottom - top };
}
const clampZoom = (zoom) => Math.min(exports.MAX_ZOOM, Math.max(exports.MIN_ZOOM, zoom));
exports.clampZoom = clampZoom;
/** View that shows all of `bounds` in a viewport of the given size. */
function fit(bounds, width, height, margin = 24) {
    const zoom = Math.min(1, Math.max(1, width - margin * 2) / Math.max(1, bounds.width), Math.max(1, height - margin * 2) / Math.max(1, bounds.height));
    return {
        zoom: (0, exports.clampZoom)(zoom),
        pan: { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 },
    };
}
/** Zooms keeping still the point that is dx, dy screen px away from the centre. */
function zoomAt(view, zoom, dx, dy) {
    const next = (0, exports.clampZoom)(zoom);
    return {
        zoom: next,
        pan: {
            x: view.pan.x + dx / view.zoom - dx / next,
            y: view.pan.y + dy / view.zoom - dy / next,
        },
    };
}
