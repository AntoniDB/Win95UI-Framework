"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Pagination = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const Select_1 = require("../Select");
const utils_1 = require("../../utils");
const useControlled_1 = require("../../internal/useControlled");
const pages_1 = require("./pages");
const Pagination_styles_1 = require("./Pagination.styles");
const LABELS = {
    navigation: 'Pagination',
    previous: 'Previous page',
    next: 'Next page',
    page: (page) => `Page ${page}`,
    pageSize: 'Rows per page',
    range: (from, to, total) => `${from}-${to} of ${total}`,
};
exports.Pagination = (0, react_1.forwardRef)(function Pagination({ page: pageProp, defaultPage = 1, onPageChange, count: countProp, total, pageSize: pageSizeProp, defaultPageSize, pageSizeOptions, onPageSizeChange, hasNextPage = true, siblingCount = 1, boundaryCount = 1, disabled = false, labels, className, ...rest }, ref) {
    const text = { ...LABELS, ...labels };
    const [asked, setPage] = (0, useControlled_1.useControlled)(pageProp, defaultPage);
    const [pageSize, setPageSize] = (0, useControlled_1.useControlled)(pageSizeProp, defaultPageSize ?? pageSizeOptions?.[0] ?? 10);
    const count = countProp ?? (total === undefined ? undefined : Math.ceil(total / pageSize));
    const last = count === undefined ? Infinity : Math.max(1, count);
    // rows may have been deleted since the page was chosen
    const page = Math.max(1, Math.min(asked, last));
    const canGoNext = count === undefined ? hasNextPage : page < last;
    const goTo = (next) => {
        if (next === page)
            return;
        setPage(next);
        onPageChange?.(next);
    };
    const resize = (size) => {
        setPageSize(size);
        onPageSizeChange?.(size);
        goTo(Math.floor(((page - 1) * pageSize) / size) + 1); // keeps the first row in view
    };
    // aria-disabled instead of disabled: the button would lose the focus on reaching the end
    const step = (label, glyph, by, enabled) => ((0, jsx_runtime_1.jsx)("button", { type: "button", className: (0, utils_1.cx)(Pagination_styles_1.paginationClasses.button, 'w95-focusable'), "aria-label": label, title: label, disabled: disabled, "aria-disabled": !enabled || undefined, onClick: () => enabled && goTo(page + by), children: glyph }));
    return ((0, jsx_runtime_1.jsxs)("nav", { ref: ref, "aria-label": text.navigation, className: (0, utils_1.cx)(Pagination_styles_1.paginationClasses.root, className), ...rest, children: [(0, jsx_runtime_1.jsxs)("div", { className: Pagination_styles_1.paginationClasses.pages, children: [step(text.previous, '\u25C4', -1, page > 1), count === undefined ? ((0, jsx_runtime_1.jsx)("span", { className: Pagination_styles_1.paginationClasses.text, "aria-live": "polite", children: text.page(page) })) : ((0, pages_1.pageEntries)(page, last, siblingCount, boundaryCount).map((entry) => typeof entry === 'number' ? ((0, jsx_runtime_1.jsx)("button", { type: "button", className: (0, utils_1.cx)(Pagination_styles_1.paginationClasses.button, 'w95-focusable', entry === page && Pagination_styles_1.paginationClasses.current), "aria-label": text.page(entry), "aria-current": entry === page ? 'page' : undefined, disabled: disabled, onClick: () => goTo(entry), children: entry }, entry)) : ((0, jsx_runtime_1.jsx)("span", { className: Pagination_styles_1.paginationClasses.gap, "aria-hidden": "true", children: "..." }, entry)))), step(text.next, '\u25BA', 1, canGoNext)] }), pageSizeOptions && ((0, jsx_runtime_1.jsxs)("label", { className: Pagination_styles_1.paginationClasses.size, children: [text.pageSize, (0, jsx_runtime_1.jsx)(Select_1.Select, { value: String(pageSize), disabled: disabled, options: [...new Set([...pageSizeOptions, pageSize])]
                            .sort((a, b) => a - b)
                            .map((size) => ({ value: String(size), label: String(size) })), onChange: (e) => resize(Number(e.target.value)) })] })), total !== undefined && ((0, jsx_runtime_1.jsx)("span", { className: Pagination_styles_1.paginationClasses.text, children: text.range(total === 0 ? 0 : (page - 1) * pageSize + 1, Math.min(page * pageSize, total), total) }))] }));
});
