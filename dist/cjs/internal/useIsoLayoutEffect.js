"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.useIsoLayoutEffect = void 0;
const react_1 = require("react");
/** useLayoutEffect without React 18's warning when rendering on the server. */
exports.useIsoLayoutEffect = typeof window === 'undefined' ? react_1.useEffect : react_1.useLayoutEffect;
