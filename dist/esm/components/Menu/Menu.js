import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { forwardRef, useEffect, useRef, useState } from 'react';
import { cx } from '../../utils.js';
import { useDismiss } from '../../internal/useDismiss.js';
import { useIsoLayoutEffect } from '../../internal/useIsoLayoutEffect.js';
import { useMergedRef } from '../../internal/useMergedRef.js';
import { menuClasses as c } from './Menu.styles.js';
const NO_SHIFT = { left: false, back: 0, up: 0 };
/** items of one menu level that can take focus */
function menuItems(menu) {
    return Array.from(menu?.children ?? []).filter((el) => el.matches('[role="menuitem"]:not([aria-disabled="true"])'));
}
function MenuItemRow({ entry, onLeafSelect, }) {
    const [open, setOpen] = useState(false);
    const [shift, setShift] = useState(NO_SHIFT);
    const itemRef = useRef(null);
    const submenuRef = useRef(null);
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
        if (focusSubmenu.current)
            menuItems(submenuRef.current?.firstElementChild)[0]?.focus();
        focusSubmenu.current = false;
    }, [open]);
    if (entry.separator)
        return _jsx("li", { role: "separator", className: c.separator });
    const hasSub = !!entry.items?.length;
    const activate = () => {
        if (entry.disabled)
            return;
        if (hasSub) {
            setOpen((o) => !o);
            return;
        }
        entry.onSelect?.();
        onLeafSelect?.(entry.id);
    };
    /** events of a nested submenu bubble through this item: they are not for it */
    const isOwn = (e) => e.target.closest('[role="menuitem"], [role="separator"]') === e.currentTarget;
    return (_jsxs("li", { ref: itemRef, role: "menuitem", "aria-disabled": entry.disabled || undefined, "aria-haspopup": hasSub || undefined, "aria-expanded": hasSub ? open : undefined, "data-open": open || undefined, tabIndex: entry.disabled ? -1 : 0, className: cx(c.item, entry.disabled && c.itemDisabled), onClick: (e) => { if (isOwn(e))
            activate(); }, onKeyDown: (e) => {
            if (e.defaultPrevented)
                return;
            if (e.key === 'ArrowLeft' && open) {
                e.preventDefault();
                setOpen(false);
                itemRef.current?.focus();
                return;
            }
            if (!isOwn(e))
                return;
            if (hasSub && !entry.disabled && (e.key === 'ArrowRight' || (e.key === 'Enter' && !open))) {
                e.preventDefault();
                if (open)
                    menuItems(submenuRef.current?.firstElementChild)[0]?.focus();
                else
                    focusSubmenu.current = true;
                setOpen(true);
            }
            else if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                activate();
            }
        }, onMouseEnter: hasSub && !entry.disabled ? () => setOpen(true) : undefined, onMouseLeave: hasSub ? () => setOpen(false) : undefined, children: [_jsx("span", { className: c.icon, "aria-hidden": "true", children: entry.icon }), _jsx("span", { className: c.label, children: entry.label }), entry.shortcut && _jsx("span", { className: c.shortcut, children: entry.shortcut }), hasSub && _jsx("span", { className: c.submenuArrow, "aria-hidden": "true", children: '\u25B6' }), hasSub && open && (_jsx("span", { ref: submenuRef, className: cx(c.submenu, shift.left && c.submenuLeft), style: { marginTop: -shift.up, marginLeft: -shift.back }, children: _jsx(Menu, { items: entry.items ?? [], onSelect: onLeafSelect }) }))] }));
}
export const Menu = forwardRef(function Menu({ items, onSelect, className, onKeyDown, ...rest }, ref) {
    const handleKeyDown = (e) => {
        onKeyDown?.(e);
        if (e.defaultPrevented)
            return;
        const all = menuItems(e.currentTarget);
        if (!all.length)
            return;
        const idx = all.findIndex((el) => el.contains(document.activeElement));
        let next;
        if (e.key === 'ArrowDown')
            next = (idx + 1) % all.length;
        else if (e.key === 'ArrowUp')
            next = (Math.max(idx, 0) - 1 + all.length) % all.length;
        else if (e.key === 'Home')
            next = 0;
        else if (e.key === 'End')
            next = all.length - 1;
        else
            return;
        e.preventDefault();
        all[next].focus();
    };
    return (_jsx("ul", { ref: ref, role: "menu", className: cx(c.menu, className), onKeyDown: handleKeyDown, ...rest, children: items.map((entry, i) => (_jsx(MenuItemRow, { entry: entry, onLeafSelect: onSelect }, entry.id || `sep-${i}`))) }));
});
export const MenuBar = forwardRef(function MenuBar({ menus, onSelect, className, ...rest }, ref) {
    const [openId, setOpenId] = useState(null);
    const barRef = useRef(null);
    const setBar = useMergedRef(ref, barRef);
    const focusMenu = useRef(false);
    const focusFirstItem = () => menuItems(barRef.current?.querySelector(`.${c.barPopup} > [role="menu"]`))[0]?.focus();
    useEffect(() => {
        if (openId !== null && focusMenu.current)
            focusFirstItem();
        focusMenu.current = false;
    }, [openId]);
    useDismiss({
        active: openId !== null,
        ref: barRef,
        onOutside: () => setOpenId(null),
        onEscape: () => {
            barRef.current?.querySelector(`.${c.barItemOpen}`)?.focus();
            setOpenId(null);
        },
    });
    return (_jsx("div", { ref: setBar, role: "menubar", className: cx(c.bar, className), ...rest, children: menus.map((m) => (_jsxs("span", { className: "w95-menubar__anchor", children: [_jsx("button", { type: "button", role: "menuitem", "aria-haspopup": "menu", "aria-expanded": openId === m.id, className: cx(c.barItem, 'w95-focusable', openId === m.id && c.barItemOpen), onClick: () => setOpenId((cur) => (cur === m.id ? null : m.id)), onKeyDown: (e) => {
                        if (e.key !== 'ArrowDown')
                            return;
                        e.preventDefault();
                        if (openId === m.id) {
                            focusFirstItem();
                        }
                        else {
                            focusMenu.current = true;
                            setOpenId(m.id);
                        }
                    }, onMouseEnter: () => {
                        if (openId !== null)
                            setOpenId(m.id);
                    }, children: m.label }), openId === m.id && (_jsx("span", { className: c.barPopup, children: _jsx(Menu, { items: m.items, onSelect: (id) => {
                            setOpenId(null);
                            onSelect?.(id);
                        } }) }))] }, m.id))) }));
});
