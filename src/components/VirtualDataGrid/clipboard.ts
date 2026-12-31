/** Tab separated text, the format spreadsheets use on the clipboard. */
import type { DataGridColumn } from '../DataGrid/DataGrid.types';

/** Clipboard type for what plain text cannot tell: NULL, and one cell with tabs or line breaks. */
export const CELLS_TYPE = 'application/x-win95ui-cells';
/** NULL inside CELLS_TYPE; no database text can hold this character */
const NULL_MARK = '\0';

type TsvColumn<Row> = Pick<DataGridColumn<Row>, 'key' | 'header' | 'accessor'>;

export interface ToTsvOptions {
  /** first line with the headers of the columns (default false) */
  headers?: boolean;
}

const quote = (text: string) => (/[\t\r\n]|^"/.test(text) ? `"${text.replace(/"/g, '""')}"` : text);

// with several lines all of them end, as in Excel: an empty last cell would be lost otherwise
const join = (lines: string[]) => (lines.length > 1 ? `${lines.join('\n')}\n` : lines[0] ?? '');

function serialize<Row>(rows: Row[], columns: TsvColumn<Row>[], nullText: string, header?: string): string {
  const lines = header === undefined ? [] : [header];
  for (const row of rows) {
    lines.push(
      columns
        .map((col) => {
          const value = col.accessor(row);
          return value === null ? nullText : quote(String(value ?? ''));
        })
        .join('\t')
    );
  }
  return join(lines);
}

/** Text to copy: opens as a table in a spreadsheet. NULL is left empty. */
export function toTsv<Row>(rows: Row[], columns: TsvColumn<Row>[], { headers = false }: ToTsvOptions = {}): string {
  const header = headers
    ? columns.map((c) => quote(['string', 'number'].includes(typeof c.header) ? String(c.header) : c.key)).join('\t')
    : undefined;
  return serialize(rows, columns, '', header);
}

/** Cells of a copied table, by rows. */
export function parseTsv(text: string): string[][] {
  if (text === '') return [];
  const rows: string[][] = [[]];
  const end = /[\t\r\n]|$/g;
  let at = 0;
  for (;;) {
    let value: string | null = null;
    if (text[at] === '"') {
      const quoted = /"((?:[^"]|"")*)"(?=[\t\r\n]|$)/y;
      quoted.lastIndex = at;
      const match = quoted.exec(text);
      if (match) {
        value = match[1].replace(/""/g, '"');
        at = quoted.lastIndex;
      }
    }
    if (value === null) {
      end.lastIndex = at;
      const stop = end.exec(text)!.index;
      value = text.slice(at, stop);
      at = stop;
    }
    rows[rows.length - 1].push(value);
    if (at >= text.length) return rows;
    if (text[at] === '\t') {
      at++;
      continue;
    }
    at += text[at] === '\r' && text[at + 1] === '\n' ? 2 : 1;
    if (at >= text.length) return rows; // the last line ends too
    rows.push([]);
  }
}

export function writeCells<Row>(data: DataTransfer, rows: Row[], columns: TsvColumn<Row>[]): void {
  // a single value goes as it is, to paste it in a text editor
  const single = rows.length === 1 && columns.length === 1;
  const text = single ? String(columns[0].accessor(rows[0]) ?? '') : toTsv(rows, columns);
  const exact = serialize(rows, columns, NULL_MARK);
  data.setData('text/plain', text);
  if (exact !== text) data.setData(CELLS_TYPE, exact);
}

export function readCells(data: DataTransfer): Array<Array<string | null>> {
  return parseTsv(data.getData(CELLS_TYPE) || data.getData('text/plain')).map((row) =>
    row.map((value) => (value === NULL_MARK ? null : value))
  );
}
