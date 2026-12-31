"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Dialog = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const Window_1 = require("../Window");
const utils_1 = require("../../utils");
const useDismiss_1 = require("../../internal/useDismiss");
const useMergedRef_1 = require("../../internal/useMergedRef");
const useModalFocus_1 = require("../../internal/useModalFocus");
const Dialog_styles_1 = require("./Dialog.styles");
exports.Dialog = (0, react_1.forwardRef)(function Dialog({ open, title, onClose, children, footer, width, className, ...rest }, ref) {
    const windowRef = (0, react_1.useRef)(null);
    const contentRef = (0, react_1.useRef)(null);
    const footerRef = (0, react_1.useRef)(null);
    const setWindow = (0, useMergedRef_1.useMergedRef)(ref, windowRef);
    const { startGuard, endGuard } = (0, useModalFocus_1.useModalFocus)(open, windowRef, () => (0, useModalFocus_1.getFocusable)(contentRef.current)[0] ?? (0, useModalFocus_1.getFocusable)(footerRef.current)[0]);
    (0, useDismiss_1.useDismiss)({ active: open, ref: windowRef, onEscape: onClose });
    if (!open)
        return null;
    return ((0, jsx_runtime_1.jsxs)("div", { className: Dialog_styles_1.dialogClasses.overlay, 
        // pressing the backdrop must not take focus out of the dialog
        onMouseDown: (e) => {
            if (e.target === e.currentTarget)
                e.preventDefault();
        }, children: [startGuard, (0, jsx_runtime_1.jsxs)(Window_1.Window, { ref: setWindow, "aria-modal": "true", tabIndex: -1, title: title, closable: !!onClose, onClose: onClose, width: width, className: (0, utils_1.cx)(Dialog_styles_1.dialogClasses.root, className), ...rest, children: [(0, jsx_runtime_1.jsx)("div", { ref: contentRef, className: Dialog_styles_1.dialogClasses.content, children: children }), footer && (0, jsx_runtime_1.jsx)("div", { ref: footerRef, className: Dialog_styles_1.dialogClasses.footer, children: footer })] }), endGuard] }));
});
