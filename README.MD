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

### Charts: BarChart, LineChart, PieChart and ScatterChart

The data goes as rows, as it comes from a query:

```jsx
const rows = [
  { month: 'Jan', sales: 1200, costs: 900 },
  { month: 'Feb', sales: 1500, costs: null },
];
const series = [{ key: 'sales', label: 'Sales' }, { key: 'costs', label: 'Costs' }];

<BarChart title="Sales" data={rows} x="month" series={series} />
<LineChart data={rows} x="month" series={series} area />
<PieChart data={rows} name="month" value="sales" />
<ScatterChart data={rows} x="costs" series={[{ key: 'sales' }]} />
```

- `BarChart`: `stacked` and `horizontal`, better for long names.
- `LineChart`: `area` and `stacked`. The horizontal axis can be of names, numbers or dates. If the dates come as text, pass `xType="date"`. `NULL` leaves a gap, not a zero; in stacked areas it counts as zero.
- `PieChart`: `donut`, `effect3d` and `maxSlices`: with more than 8, the smallest ones are joined in "Others". It leaves out what is not greater than zero.
- `ScatterChart`: the horizontal axis is of numbers or dates.
- Numbers can also come as text (`'12.50'`) or as `bigint`, as many drivers return them.

They fill the width of their container, 240 px high (`height`). A `Window` with only a chart inside needs a `width`, as nothing else gives it one.

In all of them, `onPointClick` tells the row, `formatValue` writes the numbers, and `colors` changes the palette. The arrow keys go through the values. Keep `data` and `series` out of the render, or in `useMemo`, so that they are not drawn again for no reason.

To save one as an image:

```jsx
const chart = useRef(null);

<BarChart ref={chart} data={rows} x="month" series={series} />
<Button onClick={() => save('sales.svg', chart.current.toSvg())}>Save</Button>
```

`save` is up to your app. The default colors can be told apart with color blindness between neighbours. There are eight: with more series they start again, so it is better to split them in several charts.

### Choose by typing: Autocomplete

```jsx
<Autocomplete
  label="Table"
  options={tables}
  getOptionLabel={(t) => t.name} // not needed if the options are texts
  getOptionKey={(t) => t.id} // needed if two options can have the same text
  value={table}
  onChange={setTable}
/>
```

- `multiple`: `value` is a list, shown as labels. Backspace removes the last one.
- `freeText`: also accepts texts that are not an option; they arrive as a string.
- Deleting the text clears the value: `null`.
- Upper case and accents do not matter when filtering. For something else, pass `filter={(option, text) => ...}`.

To search on the server, load the options in `onSearch`. It is called when the typing pauses, and with `''` when the list opens. Answers can arrive out of order, so discard the old ones:

```jsx
const [options, setOptions] = useState([]);
const [loading, setLoading] = useState(false);
const last = useRef(0);

const search = async (text) => {
  const id = ++last.current;
  setLoading(true);
  const found = await api.findTables(text);
  if (id !== last.current) return; // there is a newer search
  setOptions(found);
  setLoading(false);
};

<Autocomplete options={options} loading={loading} onSearch={search} value={table} onChange={setTable} />;
```

### Numbers: NumberField

```jsx
<NumberField label="Rows" value={rows} onChange={setRows} min={1} max={1000} step={10} />
<NumberField label="Price" value={price} onChange={setPrice} precision={2} />
```

- `onChange` is called on Enter, on leaving the field and with the arrows, not on every key. An empty field is `null`, and Escape discards what was typed.
- The decimals can be typed with a comma or a point: `1,5` and `1.5` are the same number, so `1,234` is 1.234. With both, as in `1,234.50`, the first one separates thousands.
- Values are JavaScript numbers. For a `BIGINT` or a `DECIMAL` with more than 15 digits, use `TextField`.

### Two lists: TransferList

```jsx
<TransferList
  items={columns.map((c) => ({ id: c.name, label: c.name }))}
  value={visible} // ids of the list on the right, in order
  onChange={setVisible}
  searchable
  sortable
/>
```

Ctrl and Shift select several items; double click or Enter moves them.

### Show and hide: Transition

```jsx
<Transition in={isOpen} type="collapse">
  <Details />
</Transition>
```

- `type`: `fade`, `slide` (with `direction`), `collapse` or `zoom`.
- While hidden, the children stay in the page and, except with `collapse`, keep their room. `unmountOnExit` takes them out.
- It does not move if the user prefers reduced motion.

### Pages: Pagination

```jsx
<Pagination
  total={1250} // or count={25}, if you only know the number of pages
  page={page}
  onPageChange={setPage}
  pageSize={pageSize}
  pageSizeOptions={[25, 50, 100]}
  onPageSizeChange={setPageSize}
/>
```

- If counting the rows is expensive, leave out `total` and `count` and pass `hasNextPage`: it shows *Previous*, the current page and *Next*. To know it, ask the database for one row more than you show.
- Changing the page size keeps the first row in view, so `onPageSizeChange` can be followed by `onPageChange`.
- `siblingCount` and `boundaryCount` set how many pages are shown around the current one and at each end.

### Counters: Badge

```jsx
<Badge badgeContent={unread}><MailIcon /></Badge>
<Badge dot={hasChanges}><SaveIcon /></Badge>
```

Without `badgeContent` or `dot` it is a label, as before. Numbers over `max` are shown as `99+`, and `0` is hidden unless you set `showZero`. The dot is only visual: say what it means in the name of the button.

### Stars: Rating

```jsx
<Rating aria-label="Quality" value={value} onChange={setValue} precision={0.5} />
<Rating aria-label="Average" value={3.7} readOnly />
```

Clicking the current value again, or pressing Delete, clears it, and `onChange` gets `null`. With `name` it is part of a form.

### Thumbnails: ImageList

```jsx
<ImageList
  items={[{ id: '1', src: '/beach.jpg', alt: 'Beach at sunset', title: 'beach.jpg', subtitle: '24 KB' }]}
  minColumnWidth={100} // or columns={4}
  onSelect={setSelected}
  onOpen={(id) => open(id)} // double click or Enter
/>
```

Without `onSelect`, `onOpen` or `selectedId` it is a plain list. Images load as they come into view.

### Events: Timeline

```jsx
<Timeline
  align="alternate"
  items={[
    { id: '1', time: '10:32', title: 'Backup finished', status: 'success' },
    { id: '2', time: '10:35', title: 'Migration failed', content: 'Table orders is locked', status: 'error' },
  ]}
/>
```

### While it loads: Skeleton

```jsx
{rows ? <Report rows={rows} /> : <Skeleton lines={4} width={300} />}
<Skeleton variant="rect" height={120} />
```

Texts of the new components are in English; translate them with `labels`.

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

## Components (45)

| Category | Components |
|----------|-----------|
| **Inputs** | Button, TextField, Checkbox, Radio, Select, Slider, Switch, Rating, NumberField, Autocomplete, TransferList, CodeEditor |
| **Layout** | Window, SplitPane, Tabs, GroupBox, Toolbar, StatusBar, Taskbar |
| **Navigation** | Menu, MenuBar, ContextMenu, StartMenu, TreeView, Pagination |
| **Data** | ListView, DataGrid, VirtualDataGrid, DiagramCanvas, LogConsole, Timeline, ImageList, BarChart, LineChart, PieChart, ScatterChart |
| **Feedback** | Dialog, MessageBox, ProgressBar, Tooltip, Badge, HourglassCursor, Skeleton |
| **Display** | Icon, Transition |

## License

MIT © antonidb182
