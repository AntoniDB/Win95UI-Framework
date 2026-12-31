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

#### Editing

The grid never changes `rows`: it reports what the user did and you apply it. Values arrive as text, or `null` for NULL.

```jsx
<VirtualDataGrid
  columns={columns}
  rows={rows}
  rowKey={(row) => row.id}
  height={400}
  selectedCell={cell}
  onCellSelect={setCell}
  editable={(row, colKey) => colKey !== 'id'}
  onCellEdit={(row, colKey, value) => update(row.id, colKey, value)}
  cellState={(row, colKey) => changes[row.id]?.[colKey]} // 'modified' | 'added' | 'deleted'
  resizableColumns
  onColumnResize={(colKey, width) => saveWidth(colKey, width)}
  sort={sort}
  onSortChange={setSort}
  onEndReached={loadMore}
  onCellContextMenu={(row, colKey, e) => { e.preventDefault(); setMenu({ x: e.clientX, y: e.clientY }); }}
/>
```

| Keys | |
|------|---|
| Arrows, Home/End, PageUp/PageDown, Ctrl+Home/End | Move the active cell |
| F2, Enter, double click, or just typing | Edit |
| Enter / Tab | Save and go down / to the next cell |
| Escape | Discard |
| Ctrl+0 | Set NULL (leaving the text empty saves `''`) |

- With `sort`, the grid shows the order but does not sort: pass `rows` already sorted (`ORDER BY`). Without it, it sorts by itself.
- `onEndReached` is called once per number of rows, `endReachedThreshold` rows (default `20`) before the last one.
- An `accessor` can return `null`, shown as *NULL*, or `undefined`, shown empty.

#### Blocks of cells, copy and paste

```jsx
<VirtualDataGrid
  // ...
  rangeSelection
  onRangeSelect={(range) => setRange(range)} // { from, to, rows, colKeys } or null
  editable
  onCellsEdit={(changes, extraRows) => {
    apply(changes); // [{ row, colKey, value }]
    insert(extraRows); // [{ [colKey]: value }], pasted rows that did not fit below
  }}
/>
```

- `rangeSelection`: drag, Shift+click, Shift+arrows or Ctrl+A.
- Ctrl+C copies the block, or the active cell, as a table for Excel and other spreadsheets. It copies what `accessor` returns, and only the rows loaded in `rows`.
- Ctrl+V needs `onCellsEdit`, which gets all the changes in one call. A single value fills the whole block. Cells that are not editable are skipped.
- Ctrl+0 sets the whole block to NULL.
- An empty cell pasted from a spreadsheet is `''`. NULL is kept when copying between grids.

For your own menus, `toTsv(rows, columns, { headers: true })` gives the text to copy and `parseTsv(text)` reads it back.

#### Very wide tables

When every column has a `width` in px, or with `resizableColumns`, only the columns in view are rendered. Nothing to turn on.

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

### Right click: ContextMenu

Takes the same `items` as `Menu`, and stays on screen.

```jsx
<ContextMenu open={!!menu} x={menu?.x ?? 0} y={menu?.y ?? 0} items={items} onSelect={run} onClose={() => setMenu(null)} />
```

### Tables and relationships: DiagramCanvas

```jsx
const diagram = useRef(null);

<DiagramCanvas
  ref={diagram}
  nodes={[
    { id: 'users', x: 40, y: 40, title: 'users', rows: [{ id: 'id', label: 'id', type: 'int', pk: true }] },
    { id: 'orders', x: 360, y: 90, title: 'orders', rows: [{ id: 'uid', label: 'user_id', type: 'int', fk: true }] },
  ]}
  edges={[{ id: 'fk', from: 'orders', fromRow: 'uid', to: 'users', toRow: 'id' }]}
  onNodeMove={(id, x, y) => savePosition(id, x, y)}
  onNodeActivate={openTable}
/>

diagram.current.fitView();
diagram.current.toSvg(); // standalone SVG document, as a string
```

Without saved positions, let it place the tables:

```jsx
import { layoutDiagram } from 'win95ui';

setNodes(layoutDiagram(nodes, edges)); // copies of the nodes, with x and y
```

It moves every table: referenced ones to the left, the ones that reference them to the right. With a custom theme, pass `{ theme: useTheme() }`, since its font decides the size of the tables.

- `from` is the side of the foreign key (∞) and `to` the referenced table (1).
- Lines go around the tables in their way, and lines of different relationships are drawn apart. The ones that reach the same row share their way.
- Drag the background or use the wheel to pan; Ctrl+wheel or pinch to zoom.
- `onNodeMove` is called when the node is dropped. When you update `nodes`, keep the objects that did not change.
- `zoom`, `pan` and `selectedId` can be controlled, with `onZoomChange`, `onPanChange` and `onSelect`.

### Several windows: Window

`position` places a window inside its closest positioned ancestor. `onFocus` is called when it is pressed anywhere, to bring it to the front:

```jsx
<Window
  title="Data"
  resizable
  position={position}
  onPositionChange={setPosition}
  size={size}
  onSizeChange={setSize}
  onFocus={() => bringToFront('data')}
  active={front === 'data'}
  style={{ zIndex: order.indexOf('data') }}
>
```

## Upgrading from 0.4

- `VirtualDataGrid`: Ctrl+C copies the active cell when no text is selected.
- `VirtualDataGrid`: if all the widths are known and the columns do not fit, the ones out of view are not in the DOM. This only matters to tests or CSS that look for them.
- TypeScript: `moduleResolution: "nodenext"` and `"node16"` now work.

## Upgrading from 0.3

- `DataGrid` and `VirtualDataGrid` show `null` as *NULL*, and sort empty values last in both directions.
- TypeScript: `accessor` can now return `null`, `undefined` or a boolean, which only matters if you call it yourself.

## Upgrading from 0.2

- `TreeView`: `onContextMenu` now receives `(id, event)` instead of the native event, and children keep their expanded state when their parent is collapsed.
- `StartMenu`: closes on an outside click. If a button of your own toggles it, pass its ref as `anchorRef`; the Start button of `Taskbar` needs nothing.

## Components (32)

| Category | Components |
|----------|-----------|
| **Inputs** | Button, TextField, Checkbox, Radio, Select, Slider, Switch, CodeEditor |
| **Layout** | Window, SplitPane, Tabs, GroupBox, Toolbar, StatusBar, Taskbar |
| **Navigation** | Menu, MenuBar, ContextMenu, StartMenu, TreeView |
| **Data** | ListView, DataGrid, VirtualDataGrid, DiagramCanvas, LogConsole |
| **Feedback** | Dialog, MessageBox, ProgressBar, Tooltip, Badge, HourglassCursor |
| **Display** | Icon |

## License

MIT © antonidb182
