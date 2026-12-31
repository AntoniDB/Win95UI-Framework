import { useCallback } from 'react';
import type { ForwardedRef, MutableRefObject, RefObject } from 'react';

/** Feeds one DOM node to both a forwarded ref and the component's own ref. */
export function useMergedRef<T>(forwarded: ForwardedRef<T>, own: RefObject<T>) {
  return useCallback(
    (node: T | null) => {
      (own as MutableRefObject<T | null>).current = node;
      if (typeof forwarded === 'function') forwarded(node);
      else if (forwarded) forwarded.current = node;
    },
    [forwarded, own]
  );
}
