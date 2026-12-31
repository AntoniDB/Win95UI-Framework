import { jsxs as _jsxs, jsx as _jsx } from "react/jsx-runtime";
import { useId, useRef, useState } from 'react';
import { cx } from '../../utils.js';
import { useIsoLayoutEffect } from '../../internal/useIsoLayoutEffect.js';
import { TextField } from '../TextField/index.js';
import { transferListClasses as c } from './TransferList.styles.js';
/** One of the lists: several items can be selected, with Ctrl and Shift as in Windows. */
export function Pane(props) {
    const { title, items, total, selected, onSelect, onMove, search, onSearch, searchLabel, height, disabled } = props;
    const id = useId();
    const listRef = useRef(null);
    const [activeId, setActiveId] = useState(null);
    /** where a selection with Shift starts */
    const anchorId = useRef(null);
    const indexOf = (itemId) => items.findIndex((item) => item.id === itemId);
    const active = indexOf(activeId);
    useIsoLayoutEffect(() => {
        const list = listRef.current;
        const option = active < 0 ? null : list?.children[active];
        if (!list || !option)
            return;
        const top = option.offsetTop - list.clientTop;
        if (top < list.scrollTop)
            list.scrollTop = top;
        else if (top + option.offsetHeight > list.scrollTop + list.clientHeight) {
            list.scrollTop = top + option.offsetHeight - list.clientHeight;
        }
    }, [active]);
    const isEnabled = (item) => !item.disabled;
    const rangeTo = (index) => {
        const from = Math.max(0, indexOf(anchorId.current));
        return items.slice(Math.min(from, index), Math.max(from, index) + 1).filter(isEnabled).map((item) => item.id);
    };
    const toggled = (itemId) => {
        const next = new Set(selected);
        if (!next.delete(itemId))
            next.add(itemId);
        return [...next];
    };
    const press = (e, index) => {
        if (disabled || items[index].disabled)
            return;
        const itemId = items[index].id;
        setActiveId(itemId);
        if (e.shiftKey) {
            onSelect(rangeTo(index));
            return;
        }
        anchorId.current = itemId;
        onSelect(e.ctrlKey || e.metaKey ? toggled(itemId) : [itemId]);
    };
    const onKeyDown = (e) => {
        if (disabled || !items.length || e.altKey)
            return;
        const isCtrl = e.ctrlKey || e.metaKey;
        const enabled = items.map((item, i) => (item.disabled ? -1 : i)).filter((i) => i >= 0);
        const goTo = (index) => {
            if (index === undefined)
                return;
            const itemId = items[index].id;
            setActiveId(itemId);
            if (e.shiftKey)
                onSelect(rangeTo(index));
            else if (!isCtrl) {
                anchorId.current = itemId;
                onSelect([itemId]);
            }
        };
        if (e.key === 'ArrowDown')
            goTo(enabled.find((i) => i > active));
        else if (e.key === 'ArrowUp')
            goTo(active < 0 ? enabled[enabled.length - 1] : enabled.filter((i) => i < active).pop());
        else if (e.key === 'Home')
            goTo(enabled[0]);
        else if (e.key === 'End')
            goTo(enabled[enabled.length - 1]);
        else if (isCtrl && e.key.toLowerCase() === 'a')
            onSelect(enabled.map((i) => items[i].id));
        else if (e.key === ' ' && active >= 0) {
            anchorId.current = items[active].id;
            onSelect(toggled(items[active].id));
        }
        else if (e.key === 'Enter' && selected.size)
            onMove([...selected]);
        else
            return;
        e.preventDefault();
    };
    return (_jsxs("div", { className: c.pane, children: [_jsxs("span", { id: `${id}-title`, className: c.title, children: [title, " (", search && items.length !== total ? `${items.length}/${total}` : total, ")"] }), search !== undefined && (_jsx(TextField, { fullWidth: true, type: "search", className: c.search, value: search, disabled: disabled, placeholder: searchLabel, "aria-label": `${searchLabel}: ${title}`, onChange: (e) => onSearch(e.target.value) })), _jsx("ul", { ref: listRef, role: "listbox", "aria-multiselectable": "true", "aria-labelledby": `${id}-title`, "aria-disabled": disabled || undefined, "aria-activedescendant": active >= 0 ? `${id}-${active}` : undefined, tabIndex: disabled ? -1 : 0, className: c.list, style: { height }, onKeyDown: onKeyDown, children: items.map((item, i) => (_jsxs("li", { id: `${id}-${i}`, role: "option", "aria-selected": selected.has(item.id), "aria-disabled": item.disabled || undefined, className: cx(c.item, selected.has(item.id) && c.itemSelected, i === active && c.itemActive, (disabled || item.disabled) && c.itemDisabled), onClick: (e) => press(e, i), onDoubleClick: () => !disabled && !item.disabled && onMove([item.id]), children: [item.icon && _jsx("span", { className: c.icon, "aria-hidden": "true", children: item.icon }), item.label] }, item.id))) })] }));
}
