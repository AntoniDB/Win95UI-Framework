import { forwardRef, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent } from 'react';
import { cx } from '../../utils';
import { startPointerDrag } from '../../internal/pointerDrag';
import { useMergedRef } from '../../internal/useMergedRef';
import { windowClasses as c } from './Window.styles';
import type { WindowProps, WindowSize } from './Window.types';

type Edge = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';
const ALL_EDGES: Edge[] = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];
/** the ones that do not need to move the window */
const FLOW_EDGES: Edge[] = ['s', 'e', 'se'];

export const Window = forwardRef<HTMLDivElement, WindowProps>(function Window(
  {
    title,
    icon,
    active = true,
    minimizable = false,
    maximizable = false,
    closable = false,
    onMinimize,
    onMaximize,
    onClose,
    draggable95 = false,
    position,
    onPositionChange,
    resizable = false,
    size: sizeProp,
    onSizeChange,
    minWidth = 120,
    minHeight = 60,
    width,
    height,
    className,
    style,
    children,
    ...rest
  },
  ref
) {
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [internalSize, setInternalSize] = useState<WindowSize | null>(null);
  const size = sizeProp ?? internalSize;
  const rootRef = useRef<HTMLDivElement>(null);
  const setRoot = useMergedRef(ref, rootRef);
  // handlers of the last render: they are called during a drag that started in an older one
  const latest = useRef({ onPositionChange, onSizeChange });
  latest.current = { onPositionChange, onSizeChange };

  const draggable = position ? draggable95 || !!onPositionChange : draggable95;

  const startMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!draggable || e.button !== 0 || (e.target as HTMLElement).closest('button')) return;
    const base = position ?? offset;
    startPointerDrag(e, {
      onMove: (dx, dy) => {
        const next = { x: base.x + dx, y: base.y + dy };
        if (!position) setOffset(next);
        latest.current.onPositionChange?.(next);
      },
    });
  };

  const startResize = (edge: Edge) => (e: PointerEvent<HTMLDivElement>) => {
    const root = rootRef.current;
    if (!root || e.button !== 0) return;
    const start = { width: root.offsetWidth, height: root.offsetHeight };
    startPointerDrag(e, {
      onMove: (dx, dy) => {
        const next = { ...start };
        if (edge.includes('e')) next.width = Math.max(minWidth, start.width + dx);
        if (edge.includes('w')) next.width = Math.max(minWidth, start.width - dx);
        if (edge.includes('s')) next.height = Math.max(minHeight, start.height + dy);
        if (edge.includes('n')) next.height = Math.max(minHeight, start.height - dy);
        if (sizeProp === undefined) setInternalSize(next);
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

  const mergedStyle: CSSProperties = {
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

  return (
    <div
      ref={setRoot}
      role="dialog"
      aria-label={typeof title === 'string' ? title : undefined}
      // focusable, so pressing anywhere in the window triggers onFocus and not only its controls
      tabIndex={rest.onFocus ? -1 : undefined}
      className={cx(c.root, resizable && c.resizable, className)}
      style={mergedStyle}
      {...rest}
    >
      <div
        className={cx(c.titlebar, !active && c.titlebarInactive)}
        onPointerDown={startMove}
        style={draggable ? { cursor: 'move', touchAction: 'none' } : undefined}
      >
        {icon && <span className={c.icon} aria-hidden="true">{icon}</span>}
        <span className={c.title}>{title}</span>
        <span className={c.controls}>
          {minimizable && (
            <button type="button" className={c.controlBtn} aria-label="Minimize" onClick={onMinimize}>_</button>
          )}
          {maximizable && (
            <button type="button" className={c.controlBtn} aria-label="Maximize" onClick={onMaximize}>{'\u25A1'}</button>
          )}
          {closable && (
            <button type="button" className={c.controlBtn} aria-label="Close" onClick={onClose}>{'\u00D7'}</button>
          )}
        </span>
      </div>
      <div className={c.body}>{children}</div>
      {resizable &&
        (position ? ALL_EDGES : FLOW_EDGES).map((edge) => (
          <div key={edge} className={cx(c.handle, `${c.handle}--${edge}`)} onPointerDown={startResize(edge)} />
        ))}
    </div>
  );
});
