import { useContext } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { PortalContext } from './PortalContext';

/**
 * Draws a popup at the end of the closest ThemeProvider, or of the page, so
 * nothing clips it. null: there is nowhere to draw it yet.
 */
export function usePortal(): ((popup: ReactNode) => ReactNode) | null {
  const themeRoot = useContext(PortalContext);
  const host = themeRoot === undefined && typeof document !== 'undefined' ? document.body : themeRoot;
  if (!host) return null;
  return (popup) => createPortal(themeRoot === undefined ? <div className="w95-root">{popup}</div> : popup, host);
}
