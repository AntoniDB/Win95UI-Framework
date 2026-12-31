import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { forwardRef, useRef } from 'react';
import { Menu } from '../Menu/index.js';
import { cx } from '../../utils.js';
import { useDismiss } from '../../internal/useDismiss.js';
import { useMergedRef } from '../../internal/useMergedRef.js';
import { taskbarClasses } from '../Taskbar/Taskbar.styles.js';
import { startMenuClasses as c } from './StartMenu.styles.js';
export const StartMenu = forwardRef(function StartMenu({ open, items, onSelect, onClose, brand = 'Windows 95', anchorRef, className, ...rest }, ref) {
    const rootRef = useRef(null);
    const setRoot = useMergedRef(ref, rootRef);
    useDismiss({
        active: open,
        ref: rootRef,
        onEscape: onClose,
        onOutside: onClose,
        // the button that toggles the menu closes it by itself; closing here too would make its click reopen it
        isInside: (target) => !!target.closest(`.${taskbarClasses.start}`) || !!anchorRef?.current?.contains(target),
    });
    if (!open)
        return null;
    return (_jsxs("div", { ref: setRoot, className: cx(c.root, className), role: "menu", "aria-label": "Start menu", ...rest, children: [_jsx("span", { className: c.band, "aria-hidden": "true", children: brand }), _jsx(Menu, { className: c.menu, items: items, onSelect: (id) => {
                    onSelect?.(id);
                    onClose?.();
                } })] }));
});
