"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.usePortal = usePortal;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const react_dom_1 = require("react-dom");
const PortalContext_1 = require("./PortalContext");
/**
 * Draws a popup at the end of the closest ThemeProvider, or of the page, so
 * nothing clips it. null: there is nowhere to draw it yet.
 */
function usePortal() {
    const themeRoot = (0, react_1.useContext)(PortalContext_1.PortalContext);
    const host = themeRoot === undefined && typeof document !== 'undefined' ? document.body : themeRoot;
    if (!host)
        return null;
    return (popup) => (0, react_dom_1.createPortal)(themeRoot === undefined ? (0, jsx_runtime_1.jsx)("div", { className: "w95-root", children: popup }) : popup, host);
}
