/** Tab separated text, the format spreadsheets use on the clipboard. */
import type { DataGridColumn } from '../DataGrid/DataGrid.types.js';
/** Clipboard type for what plain text cannot tell: NULL, and one cell with tabs or line breaks. */
export declare const CELLS_TYPE = "application/x-win95ui-cells";
type TsvColumn<Row> = Pick<DataGridColumn<Row>, 'key' | 'header' | 'accessor'>;
export interface ToTsvOptions {
    /** first line with the headers of the columns (default false) */
    headers?: boolean;
}
/** Text to copy: opens as a table in a spreadsheet. NULL is left empty. */
export declare function toTsv<Row>(rows: Row[], columns: TsvColumn<Row>[], { headers }?: ToTsvOptions): string;
/** Cells of a copied table, by rows. */
export declare function parseTsv(text: string): string[][];
export declare function writeCells<Row>(data: DataTransfer, rows: Row[], columns: TsvColumn<Row>[]): void;
export declare function readCells(data: DataTransfer): Array<Array<string | null>>;
export {};
