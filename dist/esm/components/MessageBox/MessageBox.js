import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { forwardRef, useRef } from 'react';
import { Window } from '../Window/index.js';
import { Button } from '../Button/index.js';
import { cx } from '../../utils.js';
import { useDismiss } from '../../internal/useDismiss.js';
import { useModalFocus } from '../../internal/useModalFocus.js';
import { messageBoxClasses as c } from './MessageBox.styles.js';
import { messageBoxIcons } from './icons.js';
export const MessageBox = forwardRef(function MessageBox({ open, title, children, icon = 'info', buttons = ['OK'], onAction, onClose, className, style }, ref) {
    const firstBtn = useRef(null);
    const windowRef = useRef(null);
    const { startGuard, endGuard } = useModalFocus(open, windowRef, () => firstBtn.current);
    useDismiss({ active: open, ref: windowRef, onEscape: onClose });
    if (!open)
        return null;
    return (_jsxs("div", { ref: ref, className: cx(c.overlay, className), style: style, role: "alertdialog", "aria-modal": "true", "aria-label": title, children: [startGuard, _jsxs(Window, { ref: windowRef, title: title, closable: true, onClose: onClose, children: [_jsxs("div", { className: c.content, children: [_jsx("span", { className: c.icon, children: messageBoxIcons[icon] }), _jsx("div", { className: c.text, children: children })] }), _jsx("div", { className: c.buttons, children: buttons.map((label, i) => (_jsx(Button, { ref: i === 0 ? firstBtn : undefined, primary: i === 0, onClick: () => {
                                onAction?.(label);
                                onClose?.();
                            }, children: label }, label))) })] }), endGuard] }));
});
