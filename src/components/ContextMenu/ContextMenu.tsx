import { forwardRef, useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Menu } from '../Menu';
import { cx } from '../../utils';
import { PortalContext } from '../../internal/PortalContext';
import { useDismiss } from '../../internal/useDismiss';
import { useIsoLayoutEffect } from '../../internal/useIsoLayoutEffect';
import { useMergedRef } from '../../internal/useMergedRef';
import { useModalFocus } from '../../internal/useModalFocus';
import { contextMenuClasses as c } from './ContextMenu.styles';
import type { ContextMenuProps } from './ContextMenu.types';

/** Start of a menu of the given size next to `at`: after it, before it if it does not fit, or against the edge. */
function place(at: number, size: number, screen: number): number {
  if (at + size <= screen) return Math.max(0, at);
  return Math.max(0, at - size >= 0 ? Math.min(at, screen) - size : screen - size);
}

export const ContextMenu = forwardRef<HTMLDivElement, ContextMenuProps>(function ContextMenu(
  { open, x, y, items, onSelect, onClose, className, style, ...rest },
  ref
) {
  const themeRoot = useContext(PortalContext);
  const host = themeRoot === undefined && typeof document !== 'undefined' ? document.body : themeRoot;
  const visible = open && !!host;
  const rootRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);
  const setRoot = useMergedRef(ref, rootRef);
  const [box, setBox] = useState({ left: x, top: y, tall: false });

  useModalFocus(visible, rootRef, () => menuRef.current);
  useDismiss({ active: visible, ref: rootRef, onEscape: onClose, onOutside: onClose });

  // before painting, so the menu never shows in the wrong place
  useIsoLayoutEffect(() => {
    const menu = menuRef.current;
    if (!visible || !menu) return;
    const { width, height } = menu.getBoundingClientRect();
    setBox({
      left: place(x, width, window.innerWidth),
      top: place(y, height, window.innerHeight),
      tall: height > window.innerHeight,
    });
  }, [visible, x, y, items]);

  const latestClose = useRef(onClose);
  useEffect(() => {
    latestClose.current = onClose;
  });
  useEffect(() => {
    if (!visible) return;
    const close = () => latestClose.current?.();
    window.addEventListener('resize', close);
    return () => window.removeEventListener('resize', close);
  }, [visible]);

  if (!visible || !host) return null;

  const menu = (
    <div
      ref={setRoot}
      className={cx(c.root, box.tall && c.tall, className)}
      style={{ left: box.left, top: box.top, ...style }}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key !== 'Tab') return;
        e.preventDefault();
        onClose?.();
      }}
      {...rest}
    >
      <Menu
        ref={menuRef}
        tabIndex={-1}
        items={items}
        onSelect={(id) => {
          onSelect?.(id);
          onClose?.();
        }}
      />
    </div>
  );
  return createPortal(themeRoot === undefined ? <div className="w95-root">{menu}</div> : menu, host);
});
