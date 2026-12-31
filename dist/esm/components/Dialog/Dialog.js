import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { forwardRef, useRef } from 'react';
import { Window } from '../Window/index.js';
import { cx } from '../../utils.js';
import { useDismiss } from '../../internal/useDismiss.js';
import { useMergedRef } from '../../internal/useMergedRef.js';
import { getFocusable, useModalFocus } from '../../internal/useModalFocus.js';
import { dialogClasses as c } from './Dialog.styles.js';
export const Dialog = forwardRef(function Dialog({ open, title, onClose, children, footer, width, className, ...rest }, ref) {
    const windowRef = useRef(null);
    const contentRef = useRef(null);
    const footerRef = useRef(null);
    const setWindow = useMergedRef(ref, windowRef);
    const { startGuard, endGuard } = useModalFocus(open, windowRef, () => getFocusable(contentRef.current)[0] ?? getFocusable(footerRef.current)[0]);
    useDismiss({ active: open, ref: windowRef, onEscape: onClose });
    if (!open)
        return null;
    return (_jsxs("div", { className: c.overlay, 
        // pressing the backdrop must not take focus out of the dialog
        onMouseDown: (e) => {
            if (e.target === e.currentTarget)
                e.preventDefault();
        }, children: [startGuard, _jsxs(Window, { ref: setWindow, "aria-modal": "true", tabIndex: -1, title: title, closable: !!onClose, onClose: onClose, width: width, className: cx(c.root, className), ...rest, children: [_jsx("div", { ref: contentRef, className: c.content, children: children }), footer && _jsx("div", { ref: footerRef, className: c.footer, children: footer })] }), endGuard] }));
});
