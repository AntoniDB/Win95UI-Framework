"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.useMergedRef = useMergedRef;
const react_1 = require("react");
/** Feeds one DOM node to both a forwarded ref and the component's own ref. */
function useMergedRef(forwarded, own) {
    return (0, react_1.useCallback)((node) => {
        own.current = node;
        if (typeof forwarded === 'function')
            forwarded(node);
        else if (forwarded)
            forwarded.current = node;
    }, [forwarded, own]);
}
