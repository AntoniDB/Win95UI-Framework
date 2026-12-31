import type { RefObject } from 'react';
export interface UseDismissOptions {
    /** whether the layer is currently open */
    active: boolean;
    ref: RefObject<HTMLElement>;
    onEscape?: () => void;
    /** pointer pressed outside of `ref` */
    onOutside?: () => void;
    /** elements outside of `ref` that must not dismiss the layer */
    isInside?: (target: Element) => boolean;
}
/** Closes a popup or modal with Escape (topmost layer only) and/or an outside press. */
export declare function useDismiss({ active, ref, onEscape, onOutside, isInside }: UseDismissOptions): void;
