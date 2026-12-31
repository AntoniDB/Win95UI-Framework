import { describe, expect, it } from 'vitest';
import { parseTsv, toTsv } from '../src';

const columns = [
  { key: 'a', header: 'A', accessor: (r: unknown[]) => r[0] as string },
  { key: 'b', header: null, accessor: (r: unknown[]) => r[1] as string },
];

describe('toTsv', () => {
  it('writes values, NULL and undefined empty', () => {
    expect(toTsv([['x', 1], [null, false], [undefined, '']], columns)).toBe('x\t1\n\tfalse\n\t\n');
  });
  it('quotes only what needs it', () => {
    expect(toTsv([['a\tb', 'say "hi"']], columns)).toBe('"a\tb"\tsay "hi"');
    expect(toTsv([['l1\nl2', '"q" x']], columns)).toBe('"l1\nl2"\t"""q"" x"');
  });
  it('adds headers, with the key when the header is not text', () => {
    expect(toTsv([['x', 'y']], columns, { headers: true })).toBe('A\tb\nx\ty\n');
  });
});

describe('parseTsv', () => {
  it('reads what Excel writes', () => {
    expect(parseTsv('a\tb\r\n1\t\r\n')).toEqual([['a', 'b'], ['1', '']]);
    expect(parseTsv('"l1\nl2"\t"say ""hi"""\r\n')).toEqual([['l1\nl2', 'say "hi"']]);
  });
  it('takes loose quotes literally', () => {
    expect(parseTsv('"a" b\tc"\n"open\tx')).toEqual([['"a" b', 'c"'], ['"open', 'x']]);
  });
  it('keeps empty lines, except the end of the last one', () => {
    expect(parseTsv('a\n\n')).toEqual([['a'], ['']]);
    expect(parseTsv('\n')).toEqual([['']]);
    expect(parseTsv('')).toEqual([]);
  });
  it('gives back what toTsv wrote', () => {
    const rows = [['', '"'], ['a\r\nb', '\t'], ['""', 'ñ "x"'], ['', '']];
    expect(parseTsv(toTsv(rows, columns))).toEqual(rows);
  });
});
