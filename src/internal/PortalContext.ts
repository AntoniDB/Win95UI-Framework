import { createContext } from 'react';

/**
 * Element of the closest ThemeProvider, where popups are portaled so they keep
 * its theme. null: not mounted yet; undefined: there is no ThemeProvider.
 */
export const PortalContext = createContext<HTMLElement | null | undefined>(undefined);
