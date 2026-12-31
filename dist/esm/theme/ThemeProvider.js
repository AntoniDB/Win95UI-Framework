import { jsx as _jsx } from "react/jsx-runtime";
import { createContext, useMemo, useState } from 'react';
import { PortalContext } from '../internal/PortalContext.js';
import { defaultTheme, mergeTheme, themeToCssVars } from './theme.js';
export const ThemeContext = createContext(defaultTheme);
export function ThemeProvider({ theme, children, className, style }) {
    const merged = useMemo(() => mergeTheme(theme), [theme]);
    const vars = useMemo(() => themeToCssVars(merged), [merged]);
    const [root, setRoot] = useState(null);
    return (_jsx(ThemeContext.Provider, { value: merged, children: _jsx("div", { ref: setRoot, className: ['w95-root', className].filter(Boolean).join(' '), style: { ...vars, ...style }, children: _jsx(PortalContext.Provider, { value: root, children: children }) }) }));
}
