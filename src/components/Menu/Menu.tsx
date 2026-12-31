import { forwardRef, useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { cx } from '../../utils';
import { useDismiss } from '../../internal/useDismiss';
import { useIsoLayoutEffect } from '../../internal/useIsoLayoutEffect';
import { useMergedRef } from '../../internal/useMergedRef';
import { menuClasses as c } from './Menu.styles';
import type { MenuEntry, MenuProps, MenuBarProps } from './Menu.types';

const NO_SHIFT = { left: false, back: 0, up: 0 };

/** items of one menu level that can take focus */
function menuItems(menu: Element | null | undefined): HTMLElement[] {
  return Array.from(menu?.children ?? []).filter(
    (el): el is HTMLElement => el.matches('[role="menuitem"]:not([aria-disabled="true"])')
  );
}

function MenuItemRow({
  entry,
  onLeafSelect,
}: {
  entry: MenuEntry;
  onLeafSelect?: (id: string) => void;
}): ReactNode {
  const [open, setOpen] = useState(false);
  const [shift, setShift] = useState(NO_SHIFT);
  const itemRef = useRef<HTMLLIElement>(null);
  const submenuRef = useRef<HTMLSpanElement>(null);
  const focusSubmenu = useRef(false);

  // keep the submenu on screen: open it to the left or, without room there either, over its parent
  useIsoLayoutEffect(() => {
    if (!open) {
      setShift(NO_SHIFT);
      return;
    }
    const box = submenuRef.current?.getBoundingClientRect();
    const item = itemRef.current?.getBoundingClientRect();
    if (box && item) {
      const overflow = Math.max(0, box.right - window.innerWidth);
      const left = overflow > 0 && item.left >= box.width;
      setShift({
        left,
        back: left ? 0 : Math.min(overflow, box.left),
        up: Math.max(0, Math.min(box.bottom - window.innerHeight, box.top)),
      });
    }
    if (focusSubmenu.current) menuItems(submenuRef.current?.firstElementChild)[0]?.focus();
    focusSubmenu.current = false;
  }, [open]);

  if (entry.separator) return <li role="separator" className={c.separator} />;
  const hasSub = !!entry.items?.length;
  const activate = () => {
    if (entry.disabled) return;
    if (hasSub) {
      setOpen((o) => !o);
      return;
    }
    entry.onSelect?.();
    onLeafSelect?.(entry.id);
  };
  /** events of a nested submenu bubble through this item: they are not for it */
  const isOwn = (e: { target: EventTarget; currentTarget: Element }) =>
    (e.target as Element).closest('[role="menuitem"], [role="separator"]') === e.currentTarget;
  return (
    <li
      ref={itemRef}
      role="menuitem"
      aria-disabled={entry.disabled || undefined}
      aria-haspopup={hasSub || undefined}
      aria-expanded={hasSub ? open : undefined}
      data-open={open || undefined}
      tabIndex={entry.disabled ? -1 : 0}
      className={cx(c.item, entry.disabled && c.itemDisabled)}
      onClick={(e) => { if (isOwn(e)) activate(); }}
      onKeyDown={(e: KeyboardEvent<HTMLLIElement>) => {
        if (e.defaultPrevented) return;
        if (e.key === 'ArrowLeft' && open) {
          e.preventDefault();
          setOpen(false);
          itemRef.current?.focus();
          return;
        }
        if (!isOwn(e)) return;
        if (hasSub && !entry.disabled && (e.key === 'ArrowRight' || (e.key === 'Enter' && !open))) {
          e.preventDefault();
          if (open) menuItems(submenuRef.current?.firstElementChild)[0]?.focus();
          else focusSubmenu.current = true;
          setOpen(true);
        } else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          activate();
        }
      }}
      onMouseEnter={hasSub && !entry.disabled ? () => setOpen(true) : undefined}
      onMouseLeave={hasSub ? () => setOpen(false) : undefined}
    >
      <span className={c.icon} aria-hidden="true">{entry.icon}</span>
      <span className={c.label}>{entry.label}</span>
      {entry.shortcut && <span className={c.shortcut}>{entry.shortcut}</span>}
      {hasSub && <span className={c.submenuArrow} aria-hidden="true">{'\u25B6'}</span>}
      {hasSub && open && (
        <span
          ref={submenuRef}
          className={cx(c.submenu, shift.left && c.submenuLeft)}
          style={{ marginTop: -shift.up, marginLeft: -shift.back }}
        >
          <Menu items={entry.items ?? []} onSelect={onLeafSelect} />
        </span>
      )}
    </li>
  );
}

export const Menu = forwardRef<HTMLUListElement, MenuProps>(function Menu(
  { items, onSelect, className, onKeyDown, ...rest },
  ref
) {
  const handleKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented) return;
    const all = menuItems(e.currentTarget);
    if (!all.length) return;
    const idx = all.findIndex((el) => el.contains(document.activeElement));
    let next: number;
    if (e.key === 'ArrowDown') next = (idx + 1) % all.length;
    else if (e.key === 'ArrowUp') next = (Math.max(idx, 0) - 1 + all.length) % all.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = all.length - 1;
    else return;
    e.preventDefault();
    all[next].focus();
  };
  return (
    <ul ref={ref} role="menu" className={cx(c.menu, className)} onKeyDown={handleKeyDown} {...rest}>
      {items.map((entry, i) => (
        <MenuItemRow key={entry.id || `sep-${i}`} entry={entry} onLeafSelect={onSelect} />
      ))}
    </ul>
  );
});

export const MenuBar = forwardRef<HTMLDivElement, MenuBarProps>(function MenuBar(
  { menus, onSelect, className, ...rest },
  ref
) {
  const [openId, setOpenId] = useState<string | null>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const setBar = useMergedRef(ref, barRef);
  const focusMenu = useRef(false);
  const focusFirstItem = () =>
    menuItems(barRef.current?.querySelector(`.${c.barPopup} > [role="menu"]`))[0]?.focus();
  useEffect(() => {
    if (openId !== null && focusMenu.current) focusFirstItem();
    focusMenu.current = false;
  }, [openId]);
  useDismiss({
    active: openId !== null,
    ref: barRef,
    onOutside: () => setOpenId(null),
    onEscape: () => {
      barRef.current?.querySelector<HTMLElement>(`.${c.barItemOpen}`)?.focus();
      setOpenId(null);
    },
  });
  return (
    <div ref={setBar} role="menubar" className={cx(c.bar, className)} {...rest}>
      {menus.map((m) => (
        <span key={m.id} className="w95-menubar__anchor">
          <button
            type="button"
            role="menuitem"
            aria-haspopup="menu"
            aria-expanded={openId === m.id}
            className={cx(c.barItem, 'w95-focusable', openId === m.id && c.barItemOpen)}
            onClick={() => setOpenId((cur) => (cur === m.id ? null : m.id))}
            onKeyDown={(e) => {
              if (e.key !== 'ArrowDown') return;
              e.preventDefault();
              if (openId === m.id) {
                focusFirstItem();
              } else {
                focusMenu.current = true;
                setOpenId(m.id);
              }
            }}
            onMouseEnter={() => {
              if (openId !== null) setOpenId(m.id);
            }}
          >
            {m.label}
          </button>
          {openId === m.id && (
            <span className={c.barPopup}>
              <Menu
                items={m.items}
                onSelect={(id) => {
                  setOpenId(null);
                  onSelect?.(id);
                }}
              />
            </span>
          )}
        </span>
      ))}
    </div>
  );
});
