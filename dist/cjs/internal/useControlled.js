"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.useControlled = useControlled;
const react_1 = require("react");
/** Value of a component that can be controlled (`value` given) or keep its own. */
function useControlled(value, initial) {
    const [internal, setInternal] = (0, react_1.useState)(initial);
    return [value === undefined ? internal : value, setInternal];
}
