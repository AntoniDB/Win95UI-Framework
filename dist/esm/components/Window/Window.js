import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { forwardRef, useRef, useState } from 'react';
import { cx } from '../../utils.js';
import { startPointerDrag } from '../../internal/pointerDrag.js';
import { useMergedRef } from '../../internal/useMergedRef.js';
import { windowClasses as c } from './Window.styles.js';
const ALL_EDGES = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];
/** the ones that do not need to move the window */
const FLOW_EDGES = ['s', 'e', 'se'];
export const Window = forwardRef(function Window({ title, icon, active = true, minimizable = false, maximizable = false, closable = false, onMinimize, onMaximize, onClose, draggable95 = false, position, onPositionChange, resizable = false, size: sizeProp, onSizeChange, minWidth = 120, minHeight = 60, width, height, className, style, children, ...rest }, ref) {
    const [offset, setOffset] = useState({ x: 0, y: 0 });
    const [internalSize, setInternalSize] = useState(null);
    const size = sizeProp ?? internalSize;
    const rootRef = useRef(null);
    const setRoot = useMergedRef(ref, rootRef);
    // handlers of the last render: they are called during a drag that started in an older one
    const latest = useRef({ onPositionChange, onSizeChange });
    latest.current = { onPositionChange, onSizeChange };
    const draggable = position ? draggable95 || !!onPositionChange : draggable95;
    const startMove = (e) => {
        if (!draggable || e.button !== 0 || e.target.closest('button'))
            return;
        const base = position ?? offset;
        startPointerDrag(e, {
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
        startPointerDrag(e, {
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
    return (_jsxs("div", { ref: setRoot, role: "dialog", "aria-label": typeof title === 'string' ? title : undefined, 
        // focusable, so pressing anywhere in the window triggers onFocus and not only its controls
        tabIndex: rest.onFocus ? -1 : undefined, className: cx(c.root, resizable && c.resizable, className), style: mergedStyle, ...rest, children: [_jsxs("div", { className: cx(c.titlebar, !active && c.titlebarInactive), onPointerDown: startMove, style: draggable ? { cursor: 'move', touchAction: 'none' } : undefined, children: [icon && _jsx("span", { className: c.icon, "aria-hidden": "true", children: icon }), _jsx("span", { className: c.title, children: title }), _jsxs("span", { className: c.controls, children: [minimizable && (_jsx("button", { type: "button", className: c.controlBtn, "aria-label": "Minimize", onClick: onMinimize, children: "_" })), maximizable && (_jsx("button", { type: "button", className: c.controlBtn, "aria-label": "Maximize", onClick: onMaximize, children: '\u25A1' })), closable && (_jsx("button", { type: "button", className: c.controlBtn, "aria-label": "Close", onClick: onClose, children: '\u00D7' }))] })] }), _jsx("div", { className: c.body, children: children }), resizable &&
                (position ? ALL_EDGES : FLOW_EDGES).map((edge) => (_jsx("div", { className: cx(c.handle, `${c.handle}--${edge}`), onPointerDown: startResize(edge) }, edge)))] }));
});
