"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MenuBar = exports.Menu = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const utils_1 = require("../../utils");
const useDismiss_1 = require("../../internal/useDismiss");
const useIsoLayoutEffect_1 = require("../../internal/useIsoLayoutEffect");
const useMergedRef_1 = require("../../internal/useMergedRef");
const Menu_styles_1 = require("./Menu.styles");
const NO_SHIFT = { left: false, back: 0, up: 0 };
/** items of one menu level that can take focus */
function menuItems(menu) {
    return Array.from(menu?.children ?? []).filter((el) => el.matches('[role="menuitem"]:not([aria-disabled="true"])'));
}
function MenuItemRow({ entry, onLeafSelect, }) {
    const [open, setOpen] = (0, react_1.useState)(false);
    const [shift, setShift] = (0, react_1.useState)(NO_SHIFT);
    const itemRef = (0, react_1.useRef)(null);
    const submenuRef = (0, react_1.useRef)(null);
    const focusSubmenu = (0, react_1.useRef)(false);
    // keep the submenu on screen: open it to the left or, without room there either, over its parent
    (0, useIsoLayoutEffect_1.useIsoLayoutEffect)(() => {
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
        return (0, jsx_runtime_1.jsx)("li", { role: "separator", className: Menu_styles_1.menuClasses.separator });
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
    return ((0, jsx_runtime_1.jsxs)("li", { ref: itemRef, role: "menuitem", "aria-disabled": entry.disabled || undefined, "aria-haspopup": hasSub || undefined, "aria-expanded": hasSub ? open : undefined, "data-open": open || undefined, tabIndex: entry.disabled ? -1 : 0, className: (0, utils_1.cx)(Menu_styles_1.menuClasses.item, entry.disabled && Menu_styles_1.menuClasses.itemDisabled), onClick: (e) => { if (isOwn(e))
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
        }, onMouseEnter: hasSub && !entry.disabled ? () => setOpen(true) : undefined, onMouseLeave: hasSub ? () => setOpen(false) : undefined, children: [(0, jsx_runtime_1.jsx)("span", { className: Menu_styles_1.menuClasses.icon, "aria-hidden": "true", children: entry.icon }), (0, jsx_runtime_1.jsx)("span", { className: Menu_styles_1.menuClasses.label, children: entry.label }), entry.shortcut && (0, jsx_runtime_1.jsx)("span", { className: Menu_styles_1.menuClasses.shortcut, children: entry.shortcut }), hasSub && (0, jsx_runtime_1.jsx)("span", { className: Menu_styles_1.menuClasses.submenuArrow, "aria-hidden": "true", children: '\u25B6' }), hasSub && open && ((0, jsx_runtime_1.jsx)("span", { ref: submenuRef, className: (0, utils_1.cx)(Menu_styles_1.menuClasses.submenu, shift.left && Menu_styles_1.menuClasses.submenuLeft), style: { marginTop: -shift.up, marginLeft: -shift.back }, children: (0, jsx_runtime_1.jsx)(exports.Menu, { items: entry.items ?? [], onSelect: onLeafSelect }) }))] }));
}
exports.Menu = (0, react_1.forwardRef)(function Menu({ items, onSelect, className, onKeyDown, ...rest }, ref) {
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
    return ((0, jsx_runtime_1.jsx)("ul", { ref: ref, role: "menu", className: (0, utils_1.cx)(Menu_styles_1.menuClasses.menu, className), onKeyDown: handleKeyDown, ...rest, children: items.map((entry, i) => ((0, jsx_runtime_1.jsx)(MenuItemRow, { entry: entry, onLeafSelect: onSelect }, entry.id || `sep-${i}`))) }));
});
exports.MenuBar = (0, react_1.forwardRef)(function MenuBar({ menus, onSelect, className, ...rest }, ref) {
    const [openId, setOpenId] = (0, react_1.useState)(null);
    const barRef = (0, react_1.useRef)(null);
    const setBar = (0, useMergedRef_1.useMergedRef)(ref, barRef);
    const focusMenu = (0, react_1.useRef)(false);
    const focusFirstItem = () => menuItems(barRef.current?.querySelector(`.${Menu_styles_1.menuClasses.barPopup} > [role="menu"]`))[0]?.focus();
    (0, react_1.useEffect)(() => {
        if (openId !== null && focusMenu.current)
            focusFirstItem();
        focusMenu.current = false;
    }, [openId]);
    (0, useDismiss_1.useDismiss)({
        active: openId !== null,
        ref: barRef,
        onOutside: () => setOpenId(null),
        onEscape: () => {
            barRef.current?.querySelector(`.${Menu_styles_1.menuClasses.barItemOpen}`)?.focus();
            setOpenId(null);
        },
    });
    return ((0, jsx_runtime_1.jsx)("div", { ref: setBar, role: "menubar", className: (0, utils_1.cx)(Menu_styles_1.menuClasses.bar, className), ...rest, children: menus.map((m) => ((0, jsx_runtime_1.jsxs)("span", { className: "w95-menubar__anchor", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", role: "menuitem", "aria-haspopup": "menu", "aria-expanded": openId === m.id, className: (0, utils_1.cx)(Menu_styles_1.menuClasses.barItem, 'w95-focusable', openId === m.id && Menu_styles_1.menuClasses.barItemOpen), onClick: () => setOpenId((cur) => (cur === m.id ? null : m.id)), onKeyDown: (e) => {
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
                    }, children: m.label }), openId === m.id && ((0, jsx_runtime_1.jsx)("span", { className: Menu_styles_1.menuClasses.barPopup, children: (0, jsx_runtime_1.jsx)(exports.Menu, { items: m.items, onSelect: (id) => {
                            setOpenId(null);
                            onSelect?.(id);
                        } }) }))] }, m.id))) }));
});
