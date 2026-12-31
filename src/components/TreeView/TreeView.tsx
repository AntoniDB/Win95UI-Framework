import { forwardRef, useMemo, useState } from 'react';
import type { KeyboardEvent, MouseEvent } from 'react';
import { HourglassCursor } from '../HourglassCursor';
import { cx } from '../../utils';
import { treeClasses as c } from './TreeView.styles';
import type { TreeNode, TreeViewProps } from './TreeView.types';

interface TreeState {
  selectedId?: string;
  isExpanded: (node: TreeNode) => boolean;
  toggle: (node: TreeNode, expanded: boolean) => void;
  onSelect?: (id: string) => void;
  onActivate?: (id: string) => void;
  onContextMenu?: (id: string, event: MouseEvent<HTMLDivElement>) => void;
}

function TreeItem({ node, tree }: { node: TreeNode; tree: TreeState }) {
  const hasChildren = node.hasChildren ?? !!node.children?.length;
  const expanded = hasChildren && tree.isExpanded(node);
  const selected = tree.selectedId === node.id;
  return (
    <li
      role="treeitem"
      aria-expanded={hasChildren ? expanded : undefined}
      aria-selected={selected}
      aria-busy={node.loading || undefined}
    >
      <div
        className={cx(c.row, selected && c.rowSelected)}
        tabIndex={0}
        onClick={() => tree.onSelect?.(node.id)}
        onDoubleClick={() => tree.onActivate?.(node.id)}
        onContextMenu={tree.onContextMenu ? (e) => tree.onContextMenu?.(node.id, e) : undefined}
        onKeyDown={(e: KeyboardEvent<HTMLDivElement>) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            tree.onSelect?.(node.id);
            if (e.key === 'Enter') tree.onActivate?.(node.id);
          }
          if (e.key === 'ArrowRight' && hasChildren && !expanded) tree.toggle(node, true);
          if (e.key === 'ArrowLeft' && expanded) tree.toggle(node, false);
        }}
      >
        {hasChildren ? (
          <button
            type="button"
            className={c.toggle}
            aria-label={expanded ? 'Collapse' : 'Expand'}
            tabIndex={-1}
            onClick={(e) => { e.stopPropagation(); tree.toggle(node, !expanded); }}
            onDoubleClick={(e) => e.stopPropagation()}
          >
            {expanded ? '-' : '+'}
          </button>
        ) : (
          <span className={c.spacer} />
        )}
        {node.loading ? (
          <span className={c.icon}><HourglassCursor size={14} /></span>
        ) : (
          node.icon && <span className={c.icon} aria-hidden="true">{node.icon}</span>
        )}
        <span className="w95-tree__text">{node.label}</span>
      </div>
      {expanded && !!node.children?.length && (
        <ul role="group" className={c.children}>
          {node.children.map((child) => (
            <TreeItem key={child.id} node={child} tree={tree} />
          ))}
        </ul>
      )}
    </li>
  );
}

export const TreeView = forwardRef<HTMLUListElement, TreeViewProps>(function TreeView(
  { nodes, onSelect, selectedId, expandedIds, onToggle, onActivate, onContextMenu, className, ...rest },
  ref
) {
  // nodes the user has toggled; the rest follow their defaultExpanded
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const controlled = useMemo(() => (expandedIds ? new Set(expandedIds) : null), [expandedIds]);

  const tree: TreeState = {
    selectedId,
    isExpanded: (node) => (controlled ? controlled.has(node.id) : toggled[node.id] ?? node.defaultExpanded ?? false),
    toggle: (node, expanded) => {
      if (!controlled) setToggled((cur) => ({ ...cur, [node.id]: expanded }));
      onToggle?.(node.id, expanded);
    },
    onSelect,
    onActivate,
    onContextMenu,
  };

  return (
    <ul ref={ref} role="tree" className={cx(c.root, className)} {...rest}>
      {nodes.map((n) => (
        <TreeItem key={n.id} node={n} tree={tree} />
      ))}
    </ul>
  );
});
