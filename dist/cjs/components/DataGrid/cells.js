"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.renderCell = renderCell;
exports.sortRows = sortRows;
const jsx_runtime_1 = require("react/jsx-runtime");
const DataGrid_styles_1 = require("./DataGrid.styles");
/** Content of a cell, shared by DataGrid and VirtualDataGrid. */
function renderCell(col, row) {
    if (col.render)
        return col.render(row);
    const value = col.accessor(row);
    if (value === null)
        return (0, jsx_runtime_1.jsx)("span", { className: DataGrid_styles_1.dataGridClasses.nullValue, children: "NULL" });
    return typeof value === 'boolean' ? String(value) : value;
}
/** Sorted copy of the rows. Empty values go last in both directions. */
function sortRows(rows, col, direction) {
    const sign = direction === 'asc' ? 1 : -1;
    return [...rows].sort((a, b) => {
        const va = col.accessor(a);
        const vb = col.accessor(b);
        const emptyA = va === null || va === undefined;
        const emptyB = vb === null || vb === undefined;
        if (emptyA || emptyB)
            return Number(emptyA) - Number(emptyB);
        if (typeof va === 'number' && typeof vb === 'number')
            return sign * (va - vb);
        return sign * String(va).localeCompare(String(vb));
    });
}
