import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { forwardRef, useState } from 'react';
import { cx } from '../../utils.js';
import { useControlled } from '../../internal/useControlled.js';
import { imageListClasses as c } from './ImageList.styles.js';
function Thumbnail({ src, alt, fit }) {
    const [isBroken, setBroken] = useState(false);
    if (isBroken) {
        return (_jsx("span", { className: c.broken, role: alt ? 'img' : undefined, "aria-label": alt || undefined, title: alt || undefined, children: _jsxs("svg", { width: "16", height: "16", viewBox: "0 0 16 16", shapeRendering: "crispEdges", "aria-hidden": "true", children: [_jsx("path", { d: "M.5 .5H15.5V15.5H.5Z", fill: "var(--w95-white)", stroke: "var(--w95-gray)" }), _jsx("path", { d: "M4 4L12 12M12 4L4 12", stroke: "#FF0000", strokeWidth: "2" })] }) }));
    }
    return (_jsx("img", { src: src, alt: alt, loading: "lazy", draggable: false, className: c.image, style: { objectFit: fit }, onError: () => setBroken(true) }));
}
export const ImageList = forwardRef(function ImageList({ items, columns, minColumnWidth = 100, gap = 8, ratio = 1, fit = 'contain', selectedId, defaultSelectedId, onSelect, onOpen, className, style, onKeyDown, ...rest }, ref) {
    const isSelectable = !!(onSelect || onOpen) || selectedId !== undefined || defaultSelectedId !== undefined;
    const [selected, setSelected] = useControlled(selectedId, defaultSelectedId);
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
    return (_jsx("ul", { ref: ref, role: isSelectable ? 'listbox' : undefined, className: cx(c.root, className), style: {
            gap,
            gridTemplateColumns: columns
                ? `repeat(${columns}, minmax(0, 1fr))`
                : `repeat(auto-fill, minmax(min(${minColumnWidth}px, 100%), 1fr))`,
            ...style,
        }, onKeyDown: handleKeyDown, ...rest, children: items.map((item) => {
            const isSelected = isSelectable && item.id === selected;
            return (_jsxs("li", { className: cx(c.item, isSelected && c.itemSelected), ...(isSelectable && {
                    role: 'option',
                    'aria-selected': isSelected,
                    tabIndex: item.id === focusable ? 0 : -1,
                    onClick: () => select(item.id),
                    onDoubleClick: () => onOpen?.(item.id),
                }), children: [_jsx("span", { className: c.frame, style: { aspectRatio: ratio }, children: _jsx(Thumbnail, { src: item.src, alt: item.alt, fit: fit }, item.src) }), item.title != null && _jsx("span", { className: c.title, children: item.title }), item.subtitle != null && _jsx("span", { className: c.subtitle, children: item.subtitle })] }, item.id));
        }) }));
});
