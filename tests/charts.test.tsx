import { createRef, StrictMode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { BarChart, Dialog, LineChart, PieChart, ScatterChart } from '../src';
import type { ChartHandle } from '../src';
import { nearest, numberTicks, timeTicks, withZero } from '../src/components/Charts/scale';
import { slicePath, thin, wallPath } from '../src/components/Charts/shapes';
import { toNumber, toTime } from '../src/components/Charts/values';

describe('chart scales', () => {
  it('has marks at round numbers around the data', () => {
    expect(numberTicks(0, 97, 5).at).toEqual([0, 20, 40, 60, 80, 100]);
    expect(numberTicks(-3, 12, 4).at).toEqual([-5, 0, 5, 10, 15]);
    expect(numberTicks(0, 0.3, 3).at).toEqual([0, 0.1, 0.2, 0.3]);
    expect(numberTicks(0, 2, 10, true).at).toEqual([0, 1, 2]);
    expect(numberTicks(0, 0, 4).at).toEqual([0, 0.5, 1]);
    expect(numberTicks(7, 7, 3).lo).toBe(0);
    expect(numberTicks(-7, -7, 3).hi).toBe(0);
    for (const [lo, hi] of [[1e15, 1e15 + 1], [1e-9, 3e-9], [-1e300, 1e300], [0.1, 0.1000001]]) {
      const { at } = numberTicks(lo, hi, 5);
      expect(at.length).toBeGreaterThan(1);
      expect(at.length).toBeLessThan(15);
      expect(new Set(at).size).toBe(at.length);
      expect(at[0]).toBeLessThanOrEqual(lo);
      expect(at[at.length - 1]).toBeGreaterThanOrEqual(hi);
    }
    expect(withZero([50, 100])).toEqual([0, 100]);
    expect(withZero([95, 100])).toEqual([95, 100]);
    expect(withZero([-100, -50])).toEqual([-100, 0]);
  });

  it('has marks at round dates, whatever the length', () => {
    const at = (a: string, b: string, count = 6) =>
      timeTicks(new Date(a).getTime(), new Date(b).getTime(), count).at.map((t) => {
        const d = new Date(t);
        return [d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes()].join('-');
      });
    expect(at('2024-01-10T00:00', '2024-06-20T00:00')).toEqual(['2024-2-1-0-0', '2024-3-1-0-0', '2024-4-1-0-0', '2024-5-1-0-0', '2024-6-1-0-0']);
    expect(at('2024-03-01T09:10', '2024-03-01T14:00')).toEqual([10, 11, 12, 13, 14].map((h) => `2024-3-1-${h}-0`));
    expect(at('1995-05-05T00:00', '2024-01-01T00:00')).toEqual([2000, 2005, 2010, 2015, 2020].map((y) => `${y}-1-1-0-0`));
    expect(at('2024-02-27T00:00', '2024-03-02T00:00')).toEqual(['2024-2-27-0-0', '2024-2-28-0-0', '2024-2-29-0-0', '2024-3-1-0-0', '2024-3-2-0-0']);
    for (const ms of [3, 900, 5e3, 1e5, 1e7, 1e9, 1e11, 1e13]) {
      const { at: ticks, format } = timeTicks(1.7e12, 1.7e12 + ms, 6);
      expect(ticks.length).toBeLessThanOrEqual(8);
      expect(new Set(ticks.map(format)).size).toBe(ticks.length);
    }
  });

  it('reads what databases return', () => {
    expect(['12.50', 7n, 0, '', ' ', null, undefined, 'x', NaN, Infinity, true].map(toNumber)).toEqual([12.5, 7, 0, null, null, null, null, null, null, null, null]);
    expect(toTime('2024-01-15')).toBe(new Date(2024, 0, 15).getTime());
    expect(toTime('2024-01-15 10:30:00')).toBe(new Date(2024, 0, 15, 10, 30).getTime());
    expect(toTime('2024-01-15 10:30:00.5+02')).toBe(Date.UTC(2024, 0, 15, 8, 30, 0, 500));
    expect([toTime('no'), toTime(null), toTime(new Date(NaN))]).toEqual([null, null, null]);
  });

  it('summarises without losing peaks', () => {
    const points = Array.from({ length: 10000 }, (_, i) => ({ x: i / 50, y: i === 5003 ? 999 : i === 7001 ? -999 : i % 7 }));
    const less = thin(points);
    expect(less.length).toBeLessThanOrEqual(800);
    expect(less).toContain(points[5003]);
    expect(less).toContain(points[7001]);
    expect([less[0], less[less.length - 1]]).toEqual([points[0], points[9999]]);
    expect(less.every((p, i) => !i || p.x > less[i - 1].x)).toBe(true);
    expect(thin(points.slice(0, 4))).toHaveLength(4);
    expect(thin([])).toEqual([]);
    expect([nearest([1, 5, 9], -3), nearest([1, 5, 9], 6), nearest([1, 5, 9], 7.1), nearest([4], 99)]).toEqual([0, 1, 2, 0]);
  });

  it('draws whole and half pies', () => {
    const e = { x: 0, y: 0, rx: 10, ry: 5 };
    expect(slicePath(e, 0, Math.PI * 2)).toBe('M10 0A10 5 0 0 1 -10 0A10 5 0 0 1 10 0z');
    expect(slicePath(e, 0, Math.PI * 1.5)).toContain(' 0 1 1 ');
    expect(wallPath(e, -1, -0.1, 4)).toBe('');
    expect(wallPath(e, -1, 9, 4)).toBe('M10 0A10 5 0 0 1 -10 0L-10 4A10 5 0 0 0 10 4z');
  });
});

const sales = [
  { mes: 'Ene', ventas: 10, gastos: '4.50' },
  { mes: 'Feb', ventas: null, gastos: 8 },
  { mes: 'Mar', ventas: -5, gastos: 6 },
];
const two = [{ key: 'ventas', label: 'Ventas' }, { key: 'gastos', label: 'Gastos' }];
const size = { width: 400, height: 240 };
const chart = () => screen.getByRole('application');
const key = (...keys: string[]) => keys.forEach((k) => fireEvent.keyDown(chart(), { key: k }));
const live = () => chart().querySelector('[aria-live]')!.textContent;
const texts = () => Array.from(chart().querySelectorAll('svg text'), (t) => t.textContent);
const path = (color: string) => chart().querySelector(`path[fill="${color}"]:not(g g path)`)?.getAttribute('d') ?? '';

describe('charts', () => {
  it('BarChart: goes through its values with the keyboard', () => {
    const onPointClick = vi.fn();
    render(<BarChart title="Año" {...size} data={sales} x="mes" series={two} onPointClick={onPointClick} />);
    expect(screen.getByRole('application', { name: 'Año' })).toBe(chart());
    expect(texts()).toEqual(expect.arrayContaining(['Año', 'Ene', 'Feb', 'Mar', 'Ventas', 'Gastos', '-5', '0', '10']));
    key('ArrowRight');
    expect(live()).toBe('Ene, Ventas: 10, Gastos: 4.5');
    key('ArrowDown', 'Enter');
    expect(live()).toBe('Ene, Gastos: 4.5, Ventas: 10');
    expect(onPointClick).toHaveBeenLastCalledWith({ row: sales[0], index: 0, key: 'gastos', value: 4.5 });
    key('ArrowRight', 'ArrowUp', 'Enter'); // NULL: nothing to press
    expect(live()).toBe('Feb, Ventas: NULL, Gastos: 8');
    expect(onPointClick).toHaveBeenCalledTimes(1);
    key('End', 'ArrowRight');
    expect(live()).toContain('Mar');
    fireEvent.blur(chart());
    expect(live()).toBe('');
  });

  it('BarChart: finds the bar under the pointer', () => {
    const onPointClick = vi.fn();
    const { container, rerender } = render(<BarChart {...size} data={[{ a: 'x', v: 5, w: 5 }]} x="a" series={[{ key: 'v' }, { key: 'w' }]} onPointClick={onPointClick} />);
    const svg = container.querySelector('svg')!;
    fireEvent.pointerMove(svg, { clientX: 200, clientY: 100 });
    expect(container.querySelector('.w95-chart__tip-title')!.textContent).toBe('x');
    expect(live()).toBe(''); // the pointer is not read aloud
    fireEvent.click(svg, { clientX: 195, clientY: 100 });
    expect(onPointClick.mock.lastCall![0].key).toBe('v');
    fireEvent.click(svg, { clientX: 230, clientY: 100 });
    expect(onPointClick.mock.lastCall![0].key).toBe('w');
    fireEvent.click(svg, { clientX: 60, clientY: 100 }); // beside them
    expect(onPointClick).toHaveBeenCalledTimes(2);
    fireEvent.pointerMove(svg, { clientX: 230, clientY: 100 });
    rerender(<BarChart {...size} data={[]} x="a" series={[{ key: 'v' }]} />); // the data goes away under it
    expect(container.textContent).toBe('No data');
    expect(screen.queryByRole('application')).toBeNull();
  });

  it('BarChart: stacks up and down from zero', () => {
    render(<BarChart {...size} stacked data={[{ x: 1, a: 5, b: 5, c: -5 }]} x="x" series={['a', 'b', 'c'].map((k) => ({ key: k, color: k }))} />);
    const [a, b, c] = ['a', 'b', 'c'].map((k) => path(k).match(/-?[\d.]+/g)!.map(Number));
    expect(a[0]).toBe(b[0]);
    expect(b[1]).toBeLessThan(a[1]);
    expect(b[1] + b[3]).toBe(a[1] - 1); // a line between them
    expect(c[1]).toBe(a[1] + a[3]);
    expect(texts()).toContain('10');
  });

  it('BarChart horizontal: up and down go through the rows', () => {
    render(<BarChart {...size} horizontal data={sales} x="mes" series={two} />);
    key('ArrowDown', 'ArrowDown', 'ArrowRight');
    expect(live()).toBe('Feb, Gastos: 8, Ventas: NULL');
  });

  it('LineChart: NULL leaves a gap, and a lone value is seen', () => {
    const data = [1, 2, null, 3, null, 4, 5].map((y, x) => ({ x, y }));
    render(<LineChart {...size} data={data} x="x" series={[{ key: 'y', color: 'red' }]} />);
    expect(chart().querySelector('path[stroke="red"]')!.getAttribute('d')!.match(/M/g)).toHaveLength(3);
    expect(path('red')).not.toBe('');
  });

  it('LineChart: puts numbers and dates in order', () => {
    const onPointClick = vi.fn();
    const data = [{ d: '2024-03-01', v: 3 }, { d: null, v: 9 }, { d: '2024-01-01', v: 1 }, { d: '2024-02-01', v: 2 }];
    const { rerender } = render(<LineChart {...size} data={data} x="d" xType="date" series={[{ key: 'v' }]} formatX={(d: Date) => `m${d.getMonth() + 1}`} onPointClick={onPointClick} />);
    key('Home', 'Enter');
    expect(live()).toBe('m1, v: 1');
    expect(onPointClick).toHaveBeenLastCalledWith({ row: data[2], index: 2, key: 'v', value: 1 });
    key('End');
    expect(live()).toBe('m3, v: 3');
    rerender(<LineChart {...size} data={[{ y: 2024, v: 1500 }, { y: 2023, v: 1000 }]} x="y" series={[{ key: 'v' }]} />);
    key('Home');
    expect(live()).toBe('2023, v: 1,000');
  });

  it('LineChart: stacked areas add up, but tell their own value', () => {
    render(<LineChart {...size} stacked data={[{ x: 'a', p: 30, q: 50 }, { x: 'b', p: null, q: 60 }]} x="x" series={[{ key: 'p' }, { key: 'q' }]} />);
    expect(texts()).toContain('80');
    key('End', 'ArrowDown');
    expect(live()).toBe('b, q: 60, p: NULL');
  });

  it('PieChart: joins the smallest ones and leaves out what has no size', () => {
    const onPointClick = vi.fn();
    const data = [['a', 50], ['b', 2], ['c', 30], ['d', 0], ['e', null], ['f', -4], ['g', 3], [null, 15]].map(([n, v]) => ({ n, v }));
    render(<PieChart {...size} data={data} name="n" value="v" maxSlices={4} labels={{ others: 'Otros' }} onPointClick={onPointClick} />);
    key('Home');
    expect(live()).toBe('a: 50 (50%)');
    key('End', 'Enter');
    expect(live()).toBe('Otros: 5 (5%)');
    expect(onPointClick).toHaveBeenLastCalledWith({ name: 'Otros', value: 5, share: 0.05, rows: [data[1], data[6]] });
    expect(texts()).toEqual(expect.arrayContaining(['a', 'c', 'NULL', 'Otros']));
    expect(texts()).not.toContain('b');
  });

  it('PieChart: finds the slice under the pointer', () => {
    const onPointClick = vi.fn();
    const { container, rerender } = render(<PieChart {...size} legend={false} data={[{ n: 'r', v: 1 }, { n: 'l', v: 1 }]} name="n" value="v" onPointClick={onPointClick} />);
    const svg = container.querySelector('svg')!;
    fireEvent.click(svg, { clientX: 230, clientY: 118 });
    expect(onPointClick.mock.lastCall![0].name).toBe('r');
    fireEvent.click(svg, { clientX: 170, clientY: 100 });
    expect(onPointClick.mock.lastCall![0].name).toBe('l');
    rerender(<PieChart {...size} donut legend={false} data={[{ n: 'r', v: 1 }]} name="n" value="v" onPointClick={onPointClick} />);
    fireEvent.click(svg, { clientX: 200, clientY: 118 }); // the hole
    expect(onPointClick).toHaveBeenCalledTimes(2);
  });

  it('ScatterChart: skips rows without a point, and changes to the closest of another series', () => {
    const onPointClick = vi.fn();
    const data = [{ x: 9, a: 1 }, { x: 1, a: 2 }, { x: null, a: 3 }, { x: 5, a: 4 }, { x: 8, b: 7 }, { x: 0, b: 6 }];
    render(<ScatterChart {...size} data={data} x="x" series={[{ key: 'a' }, { key: 'b' }]} onPointClick={onPointClick} />);
    key('Home');
    expect(live()).toBe('1, a: 2');
    key('End', 'ArrowDown');
    expect(live()).toBe('8, b: 7');
    key('Enter');
    expect(onPointClick).toHaveBeenLastCalledWith({ row: data[4], index: 4, key: 'b', value: 7 });
  });

  it('every chart copes with little or no data', () => {
    const series = [{ key: 'v' }];
    for (const data of [[], [{ n: 'a', v: null }], [{ n: 'a', v: 'text' }], [{}]] as { n?: string; v?: unknown }[][]) {
      for (const ui of [
        <BarChart {...size} data={data} x="n" series={series} labels={{ noData: 'Vacío' }} />,
        <LineChart {...size} data={data} x="n" series={series} labels={{ noData: 'Vacío' }} />,
        <PieChart {...size} data={data} name="n" value="v" labels={{ noData: 'Vacío' }} />,
        <ScatterChart {...size} data={data} x="n" series={series} labels={{ noData: 'Vacío' }} />,
      ]) {
        const { container, unmount } = render(ui);
        expect(container.textContent).toBe('Vacío');
        unmount();
      }
    }
    for (const v of [0, 5, -5]) {
      for (const width of [400, 30, 5, 0]) {
        const at = { height: 100, width };
        const { container, unmount } = render(
          <StrictMode>
            <BarChart {...at} data={[{ n: 'a', v }]} x="n" series={series} />
            <BarChart {...at} horizontal data={[{ n: 'a', v }]} x="n" series={series} />
            <LineChart {...at} area data={[{ n: new Date(), v }]} x="n" series={series} />
            <LineChart {...at} data={[{ n: 3, v }]} x="n" series={series} />
            <PieChart {...at} effect3d data={[{ n: 'a', v }]} name="n" value="v" />
            <ScatterChart {...at} data={[{ n: 3, v }]} x="n" series={series} />
          </StrictMode>
        );
        expect(container.innerHTML).not.toMatch(/NaN|Infinity|undefined|(width|height)="-/);
        unmount();
      }
    }
  });

  it('is saved as an SVG document of its own', () => {
    const ref = createRef<ChartHandle>();
    render(<BarChart ref={ref} title="A & B" {...size} data={sales} x="mes" series={two} />);
    key('Home');
    const doc = new DOMParser().parseFromString(ref.current!.toSvg(), 'image/svg+xml');
    expect(doc.querySelector('parsererror')).toBeNull();
    expect(doc.documentElement.getAttribute('viewBox')).toBe('0 0 396 236');
    expect(doc.documentElement.textContent).toContain('A & B');
    expect(ref.current!.toSvg()).not.toMatch(/var\(|class=/);
  });

  it('Escape hides the tooltip before closing the dialog', () => {
    const onClose = vi.fn();
    render(<Dialog open title="d" onClose={onClose}><BarChart {...size} data={sales} x="mes" series={two} /></Dialog>);
    key('Home', 'Escape');
    expect(onClose).not.toHaveBeenCalled();
    key('Escape');
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
