import { useCallback } from 'react';
/** Feeds one DOM node to both a forwarded ref and the component's own ref. */
export function useMergedRef(forwarded, own) {
    return useCallback((node) => {
        own.current = node;
        if (typeof forwarded === 'function')
            forwarded(node);
        else if (forwarded)
            forwarded.current = node;
    }, [forwarded, own]);
}
