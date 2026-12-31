import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { TreeView } from '../src';
import type { TreeNode } from '../src';

const nodes: TreeNode[] = [
  { id: 'db', label: 'db', children: [{ id: 'tables', label: 'tables', children: [{ id: 'users', label: 'users' }] }] },
];

describe('TreeView', () => {
  it('loads children on demand', () => {
    const load = vi.fn();
    function Lazy() {
      const [node, setNode] = useState<TreeNode>({ id: 'db', label: 'db', hasChildren: true });
      return (
        <TreeView
          nodes={[node]}
          onToggle={(id, expanded) => {
            load(id, expanded);
            setNode({ ...node, loading: true });
            setTimeout(() => setNode({ ...node, children: [{ id: 't', label: 'users' }] }));
          }}
        />
      );
    }
    render(<Lazy />);
    fireEvent.click(screen.getByLabelText('Expand'));
    expect(load).toHaveBeenCalledWith('db', true);
    expect(screen.getByRole('treeitem').getAttribute('aria-busy')).toBe('true');
    return screen.findByText('users');
  });
  it('is controlled by expandedIds', () => {
    const onToggle = vi.fn();
    const { rerender } = render(<TreeView nodes={nodes} expandedIds={[]} onToggle={onToggle} />);
    fireEvent.click(screen.getByLabelText('Expand'));
    expect(onToggle).toHaveBeenCalledWith('db', true);
    expect(screen.queryByText('tables')).toBeNull();
    rerender(<TreeView nodes={nodes} expandedIds={['db', 'tables']} onToggle={onToggle} />);
    expect(screen.getByText('users')).toBeTruthy();
  });
  it('honours defaultExpanded and the arrow keys when uncontrolled', () => {
    render(<TreeView nodes={[{ ...nodes[0], defaultExpanded: true }]} />);
    const row = screen.getByText('db').parentElement!;
    expect(screen.getByText('tables')).toBeTruthy();
    fireEvent.keyDown(row, { key: 'ArrowLeft' });
    expect(screen.queryByText('tables')).toBeNull();
    fireEvent.keyDown(row, { key: 'ArrowRight' });
    expect(screen.getByText('tables')).toBeTruthy();
  });
  it('activates with double click and Enter, not from the expand button', () => {
    const onActivate = vi.fn();
    render(<TreeView nodes={nodes} onActivate={onActivate} />);
    fireEvent.doubleClick(screen.getByLabelText('Expand'));
    expect(onActivate).not.toHaveBeenCalled();
    fireEvent.doubleClick(screen.getByText('db'));
    fireEvent.keyDown(screen.getByText('db').parentElement!, { key: 'Enter' });
    expect(onActivate.mock.calls).toEqual([['db'], ['db']]);
  });
  it('reports the node of a context menu', () => {
    const onContextMenu = vi.fn((_: string, e: { preventDefault(): void }) => e.preventDefault());
    render(<TreeView nodes={nodes} expandedIds={['db']} onContextMenu={onContextMenu} />);
    expect(fireEvent.contextMenu(screen.getByText('tables'))).toBe(false);
    expect(onContextMenu).toHaveBeenCalledTimes(1);
    expect(onContextMenu.mock.calls[0][0]).toBe('tables');
  });
});
