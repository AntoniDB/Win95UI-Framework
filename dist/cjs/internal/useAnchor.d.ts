import type { CSSProperties, RefObject } from 'react';
/**
 * Position of a popup under an element, or over it if there is more room, and
 * as wide as it. It follows the element when something scrolls or changes size.
 */
export declare function useAnchor(active: boolean, anchor: RefObject<HTMLElement>, maxHeight: number): CSSProperties;
