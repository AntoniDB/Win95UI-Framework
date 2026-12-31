"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TransferList = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const utils_1 = require("../../utils");
const matches_1 = require("../../internal/matches");
const useControlled_1 = require("../../internal/useControlled");
const Pane_1 = require("./Pane");
const TransferList_styles_1 = require("./TransferList.styles");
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
exports.TransferList = (0, react_1.forwardRef)(function TransferList({ items, value: valueProp, defaultValue = EMPTY, onChange, searchable = false, sortable = false, height = 180, disabled = false, labels, className, ...rest }, ref) {
    const text = { ...LABELS, ...labels };
    const [value, setValue] = (0, useControlled_1.useControlled)(valueProp, defaultValue);
    /** of both lists: moving an item keeps it selected */
    const [selection, setSelection] = (0, react_1.useState)(new Set());
    const [searches, setSearches] = (0, react_1.useState)({ left: '', right: '' });
    const byId = new Map(items.map((item) => [item.id, item]));
    const chosen = new Set(value);
    const left = items.filter((item) => !chosen.has(item.id));
    const right = value.flatMap((id) => byId.get(id) ?? []);
    const side = (all, search) => {
        const matches = (0, matches_1.createMatcher)(search);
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
    const button = (name, glyph, enabled, onClick) => ((0, jsx_runtime_1.jsx)("button", { type: "button", className: (0, utils_1.cx)(TransferList_styles_1.transferListClasses.button, 'w95-focusable'), "aria-label": name, title: name, disabled: disabled, "aria-disabled": !enabled || undefined, onClick: () => enabled && onClick(), children: glyph }));
    return ((0, jsx_runtime_1.jsxs)("div", { ref: ref, role: "group", className: (0, utils_1.cx)(TransferList_styles_1.transferListClasses.root, className), ...rest, children: [(0, jsx_runtime_1.jsx)(Pane_1.Pane, { title: text.available, items: from.shown, total: left.length, selected: new Set(from.selected), onSelect: (ids) => select(ids, to.selected), onMove: add, search: searchable ? searches.left : undefined, onSearch: (search) => setSearches({ ...searches, left: search }), searchLabel: text.search, height: height, disabled: disabled }), (0, jsx_runtime_1.jsxs)("div", { className: TransferList_styles_1.transferListClasses.buttons, children: [button(text.add, '>', from.selected.length > 0, () => add(from.selected)), button(text.addAll, '>>', from.enabled.length > 0, () => add(from.enabled)), button(text.remove, '<', to.selected.length > 0, () => remove(to.selected)), button(text.removeAll, '<<', to.enabled.length > 0, () => remove(to.enabled))] }), (0, jsx_runtime_1.jsx)(Pane_1.Pane, { title: text.chosen, items: to.shown, total: right.length, selected: new Set(to.selected), onSelect: (ids) => select(ids, from.selected), onMove: remove, search: searchable ? searches.right : undefined, onSearch: (search) => setSearches({ ...searches, right: search }), searchLabel: text.search, height: height, disabled: disabled }), sortable && ((0, jsx_runtime_1.jsxs)("div", { className: TransferList_styles_1.transferListClasses.buttons, children: [button(text.moveUp, '\u25B2', canSort, () => sort(-1)), button(text.moveDown, '\u25BC', canSort, () => sort(1))] }))] }));
});
