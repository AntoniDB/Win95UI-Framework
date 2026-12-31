import { jsx as _jsx } from "react/jsx-runtime";
import { useContext } from 'react';
import { createPortal } from 'react-dom';
import { PortalContext } from './PortalContext.js';
/**
 * Draws a popup at the end of the closest ThemeProvider, or of the page, so
 * nothing clips it. null: there is nowhere to draw it yet.
 */
export function usePortal() {
    const themeRoot = useContext(PortalContext);
    const host = themeRoot === undefined && typeof document !== 'undefined' ? document.body : themeRoot;
    if (!host)
        return null;
    return (popup) => createPortal(themeRoot === undefined ? _jsx("div", { className: "w95-root", children: popup }) : popup, host);
}
