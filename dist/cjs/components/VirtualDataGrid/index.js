"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.toTsv = exports.parseTsv = exports.VirtualDataGrid = void 0;
var VirtualDataGrid_1 = require("./VirtualDataGrid");
Object.defineProperty(exports, "VirtualDataGrid", { enumerable: true, get: function () { return VirtualDataGrid_1.VirtualDataGrid; } });
var clipboard_1 = require("./clipboard");
Object.defineProperty(exports, "parseTsv", { enumerable: true, get: function () { return clipboard_1.parseTsv; } });
Object.defineProperty(exports, "toTsv", { enumerable: true, get: function () { return clipboard_1.toTsv; } });
