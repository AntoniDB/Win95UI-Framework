import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { forwardRef, useState } from 'react';
import { cx } from '../../utils.js';
import { createMatcher } from '../../internal/matches.js';
import { useControlled } from '../../internal/useControlled.js';
import { Pane } from './Pane.js';
import { transferListClasses as c } from './TransferList.styles.js';
const LABELS = {
    available: 'Available',
    chosen: 'Chosen',
    add: 'Add',
    addAll: 'Add all',
    remove: 'Remove',
    removeAll: 'Remove all',
    moveUp: 'Move up',
    moveDown: 'Move down',
    search: 'Search',
};
const EMPTY = [];
export const TransferList = forwardRef(function TransferList({ items, value: valueProp, defaultValue = EMPTY, onChange, searchable = false, sortable = false, height = 180, disabled = false, labels, className, ...rest }, ref) {
    const text = { ...LABELS, ...labels };
    const [value, setValue] = useControlled(valueProp, defaultValue);
    /** of both lists: moving an item keeps it selected */
    const [selection, setSelection] = useState(new Set());
    const [searches, setSearches] = useState({ left: '', right: '' });
    const byId = new Map(items.map((item) => [item.id, item]));
    const chosen = new Set(value);
    const left = items.filter((item) => !chosen.has(item.id));
    const right = value.flatMap((id) => byId.get(id) ?? []);
    const side = (all, search) => {
        const matches = createMatcher(search);
        const shown = searchable && search ? all.filter((item) => matches(item.label)) : all;
        const enabled = shown.filter((item) => !item.disabled).map((item) => item.id);
        // items that are filtered out are not moved, although they were selected before
        return { all, shown, enabled, selected: enabled.filter((id) => selection.has(id)) };
    };
    const from = side(left, searches.left);
    const to = side(right, searches.right);
    const change = (next) => {
        setValue(next);
        onChange?.(next);
    };
    const select = (ids, other) => setSelection(new Set([...ids, ...other]));
    const add = (ids) => {
        if (!ids.length)
            return;
        const moved = new Set(ids);
        select(ids, []);
        change([...value, ...items.filter((item) => moved.has(item.id)).map((item) => item.id)]);
    };
    const remove = (ids) => {
        if (!ids.length)
            return;
        const moved = new Set(ids);
        select(ids, []);
        change(value.filter((id) => !moved.has(id)));
    };
    // with a filter, the place among the hidden ones would be a surprise
    const canSort = !(searchable && searches.right) && to.selected.length > 0;
    const sort = (by) => {
        const order = right.map((item) => item.id);
        const moving = new Set(to.selected);
        const indexes = order.map((_, i) => i);
        for (const i of by === -1 ? indexes : indexes.reverse()) {
            const other = order[i + by];
            if (moving.has(order[i]) && other !== undefined && !moving.has(other))
                [order[i], order[i + by]] = [other, order[i]];
        }
        if (order.some((id, i) => id !== right[i].id))
            change([...order, ...value.filter((id) => !byId.has(id))]);
    };
    // aria-disabled instead of disabled: the button would lose the focus after moving the last item
    const button = (name, glyph, enabled, onClick) => (_jsx("button", { type: "button", className: cx(c.button, 'w95-focusable'), "aria-label": name, title: name, disabled: disabled, "aria-disabled": !enabled || undefined, onClick: () => enabled && onClick(), children: glyph }));
    return (_jsxs("div", { ref: ref, role: "group", className: cx(c.root, className), ...rest, children: [_jsx(Pane, { title: text.available, items: from.shown, total: left.length, selected: new Set(from.selected), onSelect: (ids) => select(ids, to.selected), onMove: add, search: searchable ? searches.left : undefined, onSearch: (search) => setSearches({ ...searches, left: search }), searchLabel: text.search, height: height, disabled: disabled }), _jsxs("div", { className: c.buttons, children: [button(text.add, '>', from.selected.length > 0, () => add(from.selected)), button(text.addAll, '>>', from.enabled.length > 0, () => add(from.enabled)), button(text.remove, '<', to.selected.length > 0, () => remove(to.selected)), button(text.removeAll, '<<', to.enabled.length > 0, () => remove(to.enabled))] }), _jsx(Pane, { title: text.chosen, items: to.shown, total: right.length, selected: new Set(to.selected), onSelect: (ids) => select(ids, from.selected), onMove: remove, search: searchable ? searches.right : undefined, onSearch: (search) => setSearches({ ...searches, right: search }), searchLabel: text.search, height: height, disabled: disabled }), sortable && (_jsxs("div", { className: c.buttons, children: [button(text.moveUp, '\u25B2', canSort, () => sort(-1)), button(text.moveDown, '\u25BC', canSort, () => sort(1))] }))] }));
});
