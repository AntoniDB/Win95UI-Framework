import { StrictMode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import { undo } from '@codemirror/commands';
import { EditorView, keymap, runScopeHandlers } from '@codemirror/view';
import type { Extension } from '@codemirror/state';
import { CodeEditor } from '../src/components/CodeEditor';

const type = (view: EditorView, text: string) =>
  view.dispatch({ changes: { from: view.state.doc.length, insert: text }, selection: { anchor: view.state.doc.length + text.length } });

function setup(props: Partial<React.ComponentProps<typeof CodeEditor>> = {}) {
  let view!: EditorView;
  const onChange = vi.fn();
  const ui = (extra: typeof props = {}) => (
    <CodeEditor value="select 1" onChange={onChange} onReady={(v) => (view = v)} {...props} {...extra} />
  );
  const { rerender, unmount } = render(ui());
  return { view, onChange, unmount, update: (extra: typeof props) => rerender(ui(extra)) };
}

describe('CodeEditor', () => {
  it('reports user edits but not outside changes', () => {
    const { view, onChange, update } = setup();
    type(view, ';');
    expect(onChange).toHaveBeenLastCalledWith('select 1;');
    onChange.mockClear();
    update({ value: 'select 1, 2;' });
    expect(view.state.doc.toString()).toBe('select 1, 2;');
    expect(view.state.selection.main.head).toBe(12); // still after the ';'
    expect(onChange).not.toHaveBeenCalled();
  });
  it('accepts Windows line endings without rewriting the document', () => {
    const { view, onChange, update } = setup({ value: 'a\r\nb' });
    const before = view.state;
    update({ value: 'a\nb' });
    expect(view.state.doc).toBe(before.doc);
    expect(onChange).not.toHaveBeenCalled();
  });
  it('reconfigures extensions and readOnly keeping text, cursor and history', () => {
    const { view, update } = setup({ extensions: [] });
    type(view, ' from t');
    const mark: Extension = EditorView.editorAttributes.of({ class: 'injected' });
    update({ value: 'select 1 from t', extensions: [mark], readOnly: true });
    expect(view.dom.classList.contains('injected')).toBe(true);
    expect(view.state.readOnly).toBe(true);
    expect(view.state.selection.main.head).toBe(15);
    update({ value: 'select 1 from t', extensions: [], readOnly: false });
    expect(view.dom.classList.contains('injected')).toBe(false);
    undo(view);
    expect(view.state.doc.toString()).toBe('select 1');
  });
  it('gives the app keymap precedence over the built-in one', () => {
    const run = vi.fn(() => true);
    const { view } = setup({ extensions: [keymap.of([{ key: 'Ctrl-Enter', run }])] });
    runScopeHandlers(view, new KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true }), 'editor');
    expect(run).toHaveBeenCalledTimes(1);
    expect(view.state.doc.toString()).toBe('select 1');
  });
  it('destroys the view on unmount', () => {
    const { view, unmount } = setup();
    const destroy = vi.spyOn(view, 'destroy');
    unmount();
    expect(destroy).toHaveBeenCalledTimes(1);
  });
  it('has a single working view in StrictMode', () => {
    let view!: EditorView;
    function Demo() {
      const [value, setValue] = useState('a');
      return <><CodeEditor value={value} onChange={setValue} onReady={(v) => (view = v)} /><output>{value}</output></>;
    }
    const { container } = render(<StrictMode><Demo /></StrictMode>);
    expect(container.querySelectorAll('.cm-editor')).toHaveLength(1);
    type(view, 'b');
    expect(view.state.doc.toString()).toBe('ab');
  });
});
