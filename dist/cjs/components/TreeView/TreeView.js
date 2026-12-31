"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TreeView = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const HourglassCursor_1 = require("../HourglassCursor");
const utils_1 = require("../../utils");
const TreeView_styles_1 = require("./TreeView.styles");
function TreeItem({ node, tree }) {
    const hasChildren = node.hasChildren ?? !!node.children?.length;
    const expanded = hasChildren && tree.isExpanded(node);
    const selected = tree.selectedId === node.id;
    return ((0, jsx_runtime_1.jsxs)("li", { role: "treeitem", "aria-expanded": hasChildren ? expanded : undefined, "aria-selected": selected, "aria-busy": node.loading || undefined, children: [(0, jsx_runtime_1.jsxs)("div", { className: (0, utils_1.cx)(TreeView_styles_1.treeClasses.row, selected && TreeView_styles_1.treeClasses.rowSelected), tabIndex: 0, onClick: () => tree.onSelect?.(node.id), onDoubleClick: () => tree.onActivate?.(node.id), onContextMenu: tree.onContextMenu ? (e) => tree.onContextMenu?.(node.id, e) : undefined, onKeyDown: (e) => {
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
                }, children: [hasChildren ? ((0, jsx_runtime_1.jsx)("button", { type: "button", className: TreeView_styles_1.treeClasses.toggle, "aria-label": expanded ? 'Collapse' : 'Expand', tabIndex: -1, onClick: (e) => { e.stopPropagation(); tree.toggle(node, !expanded); }, onDoubleClick: (e) => e.stopPropagation(), children: expanded ? '-' : '+' })) : ((0, jsx_runtime_1.jsx)("span", { className: TreeView_styles_1.treeClasses.spacer })), node.loading ? ((0, jsx_runtime_1.jsx)("span", { className: TreeView_styles_1.treeClasses.icon, children: (0, jsx_runtime_1.jsx)(HourglassCursor_1.HourglassCursor, { size: 14 }) })) : (node.icon && (0, jsx_runtime_1.jsx)("span", { className: TreeView_styles_1.treeClasses.icon, "aria-hidden": "true", children: node.icon })), (0, jsx_runtime_1.jsx)("span", { className: "w95-tree__text", children: node.label })] }), expanded && !!node.children?.length && ((0, jsx_runtime_1.jsx)("ul", { role: "group", className: TreeView_styles_1.treeClasses.children, children: node.children.map((child) => ((0, jsx_runtime_1.jsx)(TreeItem, { node: child, tree: tree }, child.id))) }))] }));
}
exports.TreeView = (0, react_1.forwardRef)(function TreeView({ nodes, onSelect, selectedId, expandedIds, onToggle, onActivate, onContextMenu, className, ...rest }, ref) {
    // nodes the user has toggled; the rest follow their defaultExpanded
    const [toggled, setToggled] = (0, react_1.useState)({});
    const controlled = (0, react_1.useMemo)(() => (expandedIds ? new Set(expandedIds) : null), [expandedIds]);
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
    return ((0, jsx_runtime_1.jsx)("ul", { ref: ref, role: "tree", className: (0, utils_1.cx)(TreeView_styles_1.treeClasses.root, className), ...rest, children: nodes.map((n) => ((0, jsx_runtime_1.jsx)(TreeItem, { node: n, tree: tree }, n.id))) }));
});
