import type { ReactElement, RefObject } from 'react';
export declare function getFocusable(root: Element | null): HTMLElement[];
/**
 * Focus handling for modals: moves focus inside on open, keeps Tab cycling
 * inside and gives focus back on close. Render `startGuard` right before and
 * `endGuard` right after the element in `ref`.
 */
export declare function useModalFocus(open: boolean, ref: RefObject<HTMLElement>, getInitial: () => HTMLElement | null | undefined): {
    startGuard: ReactElement;
    endGuard: ReactElement;
};
