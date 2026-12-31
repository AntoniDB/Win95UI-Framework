"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Window = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const utils_1 = require("../../utils");
const pointerDrag_1 = require("../../internal/pointerDrag");
const useMergedRef_1 = require("../../internal/useMergedRef");
const Window_styles_1 = require("./Window.styles");
const ALL_EDGES = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];
/** the ones that do not need to move the window */
const FLOW_EDGES = ['s', 'e', 'se'];
exports.Window = (0, react_1.forwardRef)(function Window({ title, icon, active = true, minimizable = false, maximizable = false, closable = false, onMinimize, onMaximize, onClose, draggable95 = false, position, onPositionChange, resizable = false, size: sizeProp, onSizeChange, minWidth = 120, minHeight = 60, width, height, className, style, children, ...rest }, ref) {
    const [offset, setOffset] = (0, react_1.useState)({ x: 0, y: 0 });
    const [internalSize, setInternalSize] = (0, react_1.useState)(null);
    const size = sizeProp ?? internalSize;
    const rootRef = (0, react_1.useRef)(null);
    const setRoot = (0, useMergedRef_1.useMergedRef)(ref, rootRef);
    // handlers of the last render: they are called during a drag that started in an older one
    const latest = (0, react_1.useRef)({ onPositionChange, onSizeChange });
    latest.current = { onPositionChange, onSizeChange };
    const draggable = position ? draggable95 || !!onPositionChange : draggable95;
    const startMove = (e) => {
        if (!draggable || e.button !== 0 || e.target.closest('button'))
            return;
        const base = position ?? offset;
        (0, pointerDrag_1.startPointerDrag)(e, {
            onMove: (dx, dy) => {
                const next = { x: base.x + dx, y: base.y + dy };
                if (!position)
                    setOffset(next);
                latest.current.onPositionChange?.(next);
            },
        });
    };
    const startResize = (edge) => (e) => {
        const root = rootRef.current;
        if (!root || e.button !== 0)
            return;
        const start = { width: root.offsetWidth, height: root.offsetHeight };
        (0, pointerDrag_1.startPointerDrag)(e, {
            onMove: (dx, dy) => {
                const next = { ...start };
                if (edge.includes('e'))
                    next.width = Math.max(minWidth, start.width + dx);
                if (edge.includes('w'))
                    next.width = Math.max(minWidth, start.width - dx);
                if (edge.includes('s'))
                    next.height = Math.max(minHeight, start.height + dy);
                if (edge.includes('n'))
                    next.height = Math.max(minHeight, start.height - dy);
                if (sizeProp === undefined)
                    setInternalSize(next);
                latest.current.onSizeChange?.(next);
                if (position && (edge.includes('w') || edge.includes('n'))) {
                    // the opposite border stays where it is, also once the minimum is reached
                    latest.current.onPositionChange?.({
                        x: edge.includes('w') ? position.x + start.width - next.width : position.x,
                        y: edge.includes('n') ? position.y + start.height - next.height : position.y,
                    });
                }
            },
        });
    };
    const mergedStyle = {
        width: size?.width ?? width,
        height: size?.height ?? height,
        ...(size ? { boxSizing: 'border-box' } : null),
        ...(position
            ? { position: 'absolute', left: position.x, top: position.y }
            : draggable95
                ? { transform: `translate(${offset.x}px, ${offset.y}px)` }
                : null),
        ...style,
    };
    return ((0, jsx_runtime_1.jsxs)("div", { ref: setRoot, role: "dialog", "aria-label": typeof title === 'string' ? title : undefined, 
        // focusable, so pressing anywhere in the window triggers onFocus and not only its controls
        tabIndex: rest.onFocus ? -1 : undefined, className: (0, utils_1.cx)(Window_styles_1.windowClasses.root, resizable && Window_styles_1.windowClasses.resizable, className), style: mergedStyle, ...rest, children: [(0, jsx_runtime_1.jsxs)("div", { className: (0, utils_1.cx)(Window_styles_1.windowClasses.titlebar, !active && Window_styles_1.windowClasses.titlebarInactive), onPointerDown: startMove, style: draggable ? { cursor: 'move', touchAction: 'none' } : undefined, children: [icon && (0, jsx_runtime_1.jsx)("span", { className: Window_styles_1.windowClasses.icon, "aria-hidden": "true", children: icon }), (0, jsx_runtime_1.jsx)("span", { className: Window_styles_1.windowClasses.title, children: title }), (0, jsx_runtime_1.jsxs)("span", { className: Window_styles_1.windowClasses.controls, children: [minimizable && ((0, jsx_runtime_1.jsx)("button", { type: "button", className: Window_styles_1.windowClasses.controlBtn, "aria-label": "Minimize", onClick: onMinimize, children: "_" })), maximizable && ((0, jsx_runtime_1.jsx)("button", { type: "button", className: Window_styles_1.windowClasses.controlBtn, "aria-label": "Maximize", onClick: onMaximize, children: '\u25A1' })), closable && ((0, jsx_runtime_1.jsx)("button", { type: "button", className: Window_styles_1.windowClasses.controlBtn, "aria-label": "Close", onClick: onClose, children: '\u00D7' }))] })] }), (0, jsx_runtime_1.jsx)("div", { className: Window_styles_1.windowClasses.body, children: children }), resizable &&
                (position ? ALL_EDGES : FLOW_EDGES).map((edge) => ((0, jsx_runtime_1.jsx)("div", { className: (0, utils_1.cx)(Window_styles_1.windowClasses.handle, `${Window_styles_1.windowClasses.handle}--${edge}`), onPointerDown: startResize(edge) }, edge)))] }));
});
