import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { forwardRef, useMemo, useState } from 'react';
import { HourglassCursor } from '../HourglassCursor/index.js';
import { cx } from '../../utils.js';
import { treeClasses as c } from './TreeView.styles.js';
function TreeItem({ node, tree }) {
    const hasChildren = node.hasChildren ?? !!node.children?.length;
    const expanded = hasChildren && tree.isExpanded(node);
    const selected = tree.selectedId === node.id;
    return (_jsxs("li", { role: "treeitem", "aria-expanded": hasChildren ? expanded : undefined, "aria-selected": selected, "aria-busy": node.loading || undefined, children: [_jsxs("div", { className: cx(c.row, selected && c.rowSelected), tabIndex: 0, onClick: () => tree.onSelect?.(node.id), onDoubleClick: () => tree.onActivate?.(node.id), onContextMenu: tree.onContextMenu ? (e) => tree.onContextMenu?.(node.id, e) : undefined, onKeyDown: (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        tree.onSelect?.(node.id);
                        if (e.key === 'Enter')
                            tree.onActivate?.(node.id);
                    }
                    if (e.key === 'ArrowRight' && hasChildren && !expanded)
                        tree.toggle(node, true);
                    if (e.key === 'ArrowLeft' && expanded)
                        tree.toggle(node, false);
                }, children: [hasChildren ? (_jsx("button", { type: "button", className: c.toggle, "aria-label": expanded ? 'Collapse' : 'Expand', tabIndex: -1, onClick: (e) => { e.stopPropagation(); tree.toggle(node, !expanded); }, onDoubleClick: (e) => e.stopPropagation(), children: expanded ? '-' : '+' })) : (_jsx("span", { className: c.spacer })), node.loading ? (_jsx("span", { className: c.icon, children: _jsx(HourglassCursor, { size: 14 }) })) : (node.icon && _jsx("span", { className: c.icon, "aria-hidden": "true", children: node.icon })), _jsx("span", { className: "w95-tree__text", children: node.label })] }), expanded && !!node.children?.length && (_jsx("ul", { role: "group", className: c.children, children: node.children.map((child) => (_jsx(TreeItem, { node: child, tree: tree }, child.id))) }))] }));
}
export const TreeView = forwardRef(function TreeView({ nodes, onSelect, selectedId, expandedIds, onToggle, onActivate, onContextMenu, className, ...rest }, ref) {
    // nodes the user has toggled; the rest follow their defaultExpanded
    const [toggled, setToggled] = useState({});
    const controlled = useMemo(() => (expandedIds ? new Set(expandedIds) : null), [expandedIds]);
    const tree = {
        selectedId,
        isExpanded: (node) => (controlled ? controlled.has(node.id) : toggled[node.id] ?? node.defaultExpanded ?? false),
        toggle: (node, expanded) => {
            if (!controlled)
                setToggled((cur) => ({ ...cur, [node.id]: expanded }));
            onToggle?.(node.id, expanded);
        },
        onSelect,
        onActivate,
        onContextMenu,
    };
    return (_jsx("ul", { ref: ref, role: "tree", className: cx(c.root, className), ...rest, children: nodes.map((n) => (_jsx(TreeItem, { node: n, tree: tree }, n.id))) }));
});
