# win95ui

A Windows 95-inspired UI component library for React. https://win95ui.vercel.app/

![npm](https://img.shields.io/npm/v/win95ui)
![license](https://img.shields.io/npm/l/win95ui)

## Preview

![Button](https://github.com/AntoniDB/Win95UI-Framework/blob/master/Assets/button_componentui.png)
![MessageBox](https://github.com/AntoniDB/Win95UI-Framework/blob/master/Assets/messagebox_code_componentui.png)
![ProgressBar](https://github.com/AntoniDB/Win95UI-Framework/blob/master/Assets/progressbar_componentui.png)
![Select](https://github.com/AntoniDB/Win95UI-Framework/blob/master/Assets/select_componentui.png)
![Tabs](https://github.com/AntoniDB/Win95UI-Framework/blob/master/Assets/tabs_componentui.png)
![TextField](https://github.com/AntoniDB/Win95UI-Framework/blob/master/Assets/textfield_componentui.png)

## Installation

```bash
npm install win95ui
```

## Usage

```jsx
import { Button, Window, MessageBox } from 'win95ui';

function App() {
  return (
    <Window title="My App">
      <Button>OK</Button>
    </Window>
  );
}
```

### Large datasets: VirtualDataGrid

`VirtualDataGrid` takes the same columns as `DataGrid`, but only renders the rows that are visible, so it stays fast with hundreds of thousands of rows. It needs a fixed `height`; every row has the same `rowHeight` (default 22px) and taller cell content is clipped.

```jsx
import { useState } from 'react';
import { VirtualDataGrid } from 'win95ui';

const rows = Array.from({ length: 100000 }, (_, i) => ({
  id: String(i),
  name: `File ${i}.txt`,
  size: (i * 7919) % 100000,
}));

const columns = [
  { key: 'name', header: 'Name', accessor: (row) => row.name },
  { key: 'size', header: 'Size (KB)', accessor: (row) => row.size, width: 120 },
];

function FileList() {
  const [selected, setSelected] = useState();
  return (
    <VirtualDataGrid
      columns={columns}
      rows={rows}
      rowKey={(row) => row.id}
      height={400}
      selectedKey={selected}
      onRowClick={(row) => setSelected(row.id)}
    />
  );
}
```

Optional props: `rowHeight` (default `22`) and `overscan`, the extra rows rendered above and below the visible area (default `8`). Click a column header, or press Enter/Space on it, to sort.

### Resizable panes: SplitPane

Each child is a pane; nest them to mix directions. `sizes` are percentages that add up to 100 (so they can be saved and restored), `minSizes` are pixels. Dividers move with the mouse and the arrow keys; with `collapsible`, dragging past the minimum, double click or Enter collapses a pane to `0`.

```jsx
<SplitPane defaultSizes={[25, 75]} minSizes={[150, 300]} collapsible={[true, false]} onSizesChange={saveLayout}>
  <TreeView nodes={nodes} />
  <SplitPane direction="vertical" defaultSizes={[70, 30]}>
    <Tabs fill keepMounted tabs={tabs} />
    <LogConsole entries={entries} />
  </SplitPane>
</SplitPane>
```

### Forms: Dialog

Unlike `MessageBox`, `Dialog` never closes on its own: it calls `onClose` from its X and from Escape, and your buttons decide the rest.

```jsx
<Dialog
  open={open}
  title="New connection"
  width={340}
  onClose={() => setOpen(false)}
  footer={<><Button primary onClick={save}>Save</Button><Button onClick={() => setOpen(false)}>Cancel</Button></>}
>
  <TextField label="Host" fullWidth />
</Dialog>
```

### Code: CodeEditor

A Win95 frame around [CodeMirror 6](https://codemirror.net/). It has its own entry point, so CodeMirror is only needed if you use it:

```bash
npm install @codemirror/state @codemirror/view @codemirror/commands @codemirror/language
```

It comes with line numbers, history and the standard keymap. Languages, autocompletion and shortcuts go in `extensions`, which take precedence over the built-in ones. Keep that array stable (a constant or `useMemo`): new instances reconfigure the editor.

```jsx
import { CodeEditor } from 'win95ui/code-editor';
import { sql } from '@codemirror/lang-sql';
import { autocompletion } from '@codemirror/autocomplete';

const extensions = [sql(), autocompletion()];

<CodeEditor value={query} onChange={setQuery} extensions={extensions} height={300} />
```

## Upgrading from 0.2

- `TreeView`: `onContextMenu` now receives `(id, event)` instead of the native event, and children keep their expanded state when their parent is collapsed.
- `StartMenu`: closes on an outside click. If a button of your own toggles it, pass its ref as `anchorRef`; the Start button of `Taskbar` needs nothing.

## Components (30)

| Category | Components |
|----------|-----------|
| **Inputs** | Button, TextField, Checkbox, Radio, Select, Slider, Switch, CodeEditor |
| **Layout** | Window, SplitPane, Tabs, GroupBox, Toolbar, StatusBar, Taskbar |
| **Navigation** | Menu, MenuBar, StartMenu, TreeView |
| **Data** | ListView, DataGrid, VirtualDataGrid, LogConsole |
| **Feedback** | Dialog, MessageBox, ProgressBar, Tooltip, Badge, HourglassCursor |
| **Display** | Icon |

## License

MIT © antonidb182
