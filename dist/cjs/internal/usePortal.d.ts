import type { ReactNode } from 'react';
/**
 * Draws a popup at the end of the closest ThemeProvider, or of the page, so
 * nothing clips it. null: there is nowhere to draw it yet.
 */
export declare function usePortal(): ((popup: ReactNode) => ReactNode) | null;
