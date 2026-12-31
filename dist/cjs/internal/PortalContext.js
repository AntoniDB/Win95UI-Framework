"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PortalContext = void 0;
const react_1 = require("react");
/**
 * Element of the closest ThemeProvider, where popups are portaled so they keep
 * its theme. null: not mounted yet; undefined: there is no ThemeProvider.
 */
exports.PortalContext = (0, react_1.createContext)(undefined);
