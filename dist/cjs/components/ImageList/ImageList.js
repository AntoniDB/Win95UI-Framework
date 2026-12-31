"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ImageList = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const utils_1 = require("../../utils");
const useControlled_1 = require("../../internal/useControlled");
const ImageList_styles_1 = require("./ImageList.styles");
function Thumbnail({ src, alt, fit }) {
    const [isBroken, setBroken] = (0, react_1.useState)(false);
    if (isBroken) {
        return ((0, jsx_runtime_1.jsx)("span", { className: ImageList_styles_1.imageListClasses.broken, role: alt ? 'img' : undefined, "aria-label": alt || undefined, title: alt || undefined, children: (0, jsx_runtime_1.jsxs)("svg", { width: "16", height: "16", viewBox: "0 0 16 16", shapeRendering: "crispEdges", "aria-hidden": "true", children: [(0, jsx_runtime_1.jsx)("path", { d: "M.5 .5H15.5V15.5H.5Z", fill: "var(--w95-white)", stroke: "var(--w95-gray)" }), (0, jsx_runtime_1.jsx)("path", { d: "M4 4L12 12M12 4L4 12", stroke: "#FF0000", strokeWidth: "2" })] }) }));
    }
    return ((0, jsx_runtime_1.jsx)("img", { src: src, alt: alt, loading: "lazy", draggable: false, className: ImageList_styles_1.imageListClasses.image, style: { objectFit: fit }, onError: () => setBroken(true) }));
}
exports.ImageList = (0, react_1.forwardRef)(function ImageList({ items, columns, minColumnWidth = 100, gap = 8, ratio = 1, fit = 'contain', selectedId, defaultSelectedId, onSelect, onOpen, className, style, onKeyDown, ...rest }, ref) {
    const isSelectable = !!(onSelect || onOpen) || selectedId !== undefined || defaultSelectedId !== undefined;
    const [selected, setSelected] = (0, useControlled_1.useControlled)(selectedId, defaultSelectedId);
    const select = (id) => {
        if (id === selected)
            return;
        setSelected(id);
        onSelect?.(id);
    };
    const handleKeyDown = (e) => {
        onKeyDown?.(e);
        if (!isSelectable || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey)
            return;
        const options = Array.from(e.currentTarget.children);
        const index = options.indexOf(e.target);
        if (index < 0)
            return; // a control inside a title
        const perRow = columns ?? options.filter((o) => o.offsetTop === options[0].offsetTop).length;
        const moves = {
            ArrowLeft: index - 1,
            ArrowRight: index + 1,
            ArrowUp: index - perRow,
            ArrowDown: index + perRow,
            Home: 0,
            End: options.length - 1,
        };
        if (e.key === 'Enter')
            onOpen?.(items[index].id);
        else if (e.key === ' ')
            select(items[index].id);
        else if (e.key in moves) {
            const next = moves[e.key];
            if (options[next]) {
                options[next].focus();
                select(items[next].id);
            }
        }
        else
            return;
        e.preventDefault();
    };
    const focusable = items.some((item) => item.id === selected) ? selected : items[0]?.id;
    return ((0, jsx_runtime_1.jsx)("ul", { ref: ref, role: isSelectable ? 'listbox' : undefined, className: (0, utils_1.cx)(ImageList_styles_1.imageListClasses.root, className), style: {
            gap,
            gridTemplateColumns: columns
                ? `repeat(${columns}, minmax(0, 1fr))`
                : `repeat(auto-fill, minmax(min(${minColumnWidth}px, 100%), 1fr))`,
            ...style,
        }, onKeyDown: handleKeyDown, ...rest, children: items.map((item) => {
            const isSelected = isSelectable && item.id === selected;
            return ((0, jsx_runtime_1.jsxs)("li", { className: (0, utils_1.cx)(ImageList_styles_1.imageListClasses.item, isSelected && ImageList_styles_1.imageListClasses.itemSelected), ...(isSelectable && {
                    role: 'option',
                    'aria-selected': isSelected,
                    tabIndex: item.id === focusable ? 0 : -1,
                    onClick: () => select(item.id),
                    onDoubleClick: () => onOpen?.(item.id),
                }), children: [(0, jsx_runtime_1.jsx)("span", { className: ImageList_styles_1.imageListClasses.frame, style: { aspectRatio: ratio }, children: (0, jsx_runtime_1.jsx)(Thumbnail, { src: item.src, alt: item.alt, fit: fit }, item.src) }), item.title != null && (0, jsx_runtime_1.jsx)("span", { className: ImageList_styles_1.imageListClasses.title, children: item.title }), item.subtitle != null && (0, jsx_runtime_1.jsx)("span", { className: ImageList_styles_1.imageListClasses.subtitle, children: item.subtitle })] }, item.id));
        }) }));
});
