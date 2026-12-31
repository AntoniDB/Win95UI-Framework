import type { ForwardedRef, RefObject } from 'react';
/** Feeds one DOM node to both a forwarded ref and the component's own ref. */
export declare function useMergedRef<T>(forwarded: ForwardedRef<T>, own: RefObject<T>): (node: T | null) => void;
