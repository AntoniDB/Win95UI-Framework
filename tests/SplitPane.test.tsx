import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { SplitPane } from '../src';
import { moveDivider, normalizeSizes, stepDivider, togglePane, toggleTarget } from '../src/components/SplitPane/resize';

const limits = (min: number[], collapsible: boolean[] = min.map(() => false)) => ({ min, collapsible });

describe('resize', () => {
  it('normalizes to 100 and falls back to equal parts', () => {
    expect(normalizeSizes([1, 3], 2)).toEqual([25, 75]);
    expect(normalizeSizes(undefined, 4)).toEqual([25, 25, 25, 25]);
    expect(normalizeSizes([50, 50], 4)).toEqual([25, 25, 25, 25]);
    expect(normalizeSizes([NaN, 50], 2)).toEqual([50, 50]);
    expect(normalizeSizes([0, 0], 2)).toEqual([50, 50]);
  });
  it('moves only the two panes next to the divider', () => {
    expect(moveDivider([20, 50, 30], 1, 60, limits([0, 0, 0]))).toEqual([20, 60, 20]);
  });
  it('stops at the minimums', () => {
    expect(moveDivider([50, 50], 0, 2, limits([20, 10]))).toEqual([20, 80]);
    expect(moveDivider([50, 50], 0, 99, limits([20, 10]))).toEqual([90, 10]);
  });
  it('does not move when both minimums do not fit', () => {
    const sizes = [50, 50];
    expect(moveDivider(sizes, 0, 70, limits([60, 60]))).toBe(sizes);
  });
  it('collapses past half of the minimum', () => {
    const l = limits([20, 20], [true, true]);
    expect(moveDivider([50, 50], 0, 11, l)).toEqual([20, 80]);
    expect(moveDivider([50, 50], 0, 9, l)).toEqual([0, 100]);
    expect(moveDivider([50, 50], 0, 95, l)).toEqual([100, 0]);
  });
  it('reopens a collapsed pane with one keyboard step', () => {
    const l = limits([20, 20], [true, true]);
    expect(stepDivider([0, 100], 0, 2, l)).toEqual([20, 80]);
    expect(stepDivider([100, 0], 0, -2, l)).toEqual([80, 20]);
  });
  it('toggles the collapsible pane of the pair', () => {
    expect(toggleTarget([50, 50], 0, [false, true])).toBe(1);
    expect(toggleTarget([50, 50], 0, [false, false])).toBe(-1);
    expect(toggleTarget([100, 0], 0, [true, true])).toBe(1);
    expect(togglePane([70, 30], 0, 1, 0, limits([0, 0]))).toEqual([100, 0]);
    expect(togglePane([100, 0], 0, 1, 30, limits([0, 0]))).toEqual([70, 30]);
  });
});

describe('SplitPane', () => {
  it('resizes with the keyboard and reports the sizes', () => {
    const onSizesChange = vi.fn();
    render(<SplitPane defaultSizes={[30, 70]} onSizesChange={onSizesChange}><p>a</p><p>b</p></SplitPane>);
    const divider = screen.getByRole('separator');
    expect(divider.getAttribute('aria-orientation')).toBe('vertical');
    fireEvent.keyDown(divider, { key: 'ArrowRight' });
    expect(onSizesChange).toHaveBeenLastCalledWith([32, 68]);
    fireEvent.keyDown(divider, { key: 'ArrowUp' });
    expect(onSizesChange).toHaveBeenCalledTimes(1);
    expect(divider.getAttribute('aria-valuenow')).toBe('32');
  });
  it('Enter collapses and restores the previous size', () => {
    const onSizesChange = vi.fn();
    render(
      <SplitPane direction="vertical" defaultSizes={[70, 30]} collapsible={[false, true]} onSizesChange={onSizesChange}>
        <p>a</p><p>b</p>
      </SplitPane>
    );
    const divider = screen.getByRole('separator');
    fireEvent.keyDown(divider, { key: 'Enter' });
    expect(onSizesChange).toHaveBeenLastCalledWith([100, 0]);
    fireEvent.keyDown(divider, { key: 'Enter' });
    expect(onSizesChange).toHaveBeenLastCalledWith([70, 30]);
  });
  it('follows `sizes` when controlled', () => {
    const { rerender } = render(<SplitPane sizes={[30, 70]}><p>a</p><p>b</p></SplitPane>);
    const divider = screen.getByRole('separator');
    fireEvent.keyDown(divider, { key: 'ArrowRight' });
    expect(divider.getAttribute('aria-valuenow')).toBe('30');
    rerender(<SplitPane sizes={[60, 40]}><p>a</p><p>b</p></SplitPane>);
    expect(divider.getAttribute('aria-valuenow')).toBe('60');
  });
  it('nests without the inner divider moving the outer one', () => {
    const outer = vi.fn();
    const inner = vi.fn();
    render(
      <SplitPane onSizesChange={outer} dividerLabel="outer">
        <p>a</p>
        <SplitPane onSizesChange={inner} dividerLabel="inner"><p>b</p><p>c</p></SplitPane>
      </SplitPane>
    );
    fireEvent.keyDown(screen.getByRole('separator', { name: 'inner' }), { key: 'ArrowRight' });
    expect(inner).toHaveBeenCalledTimes(1);
    expect(outer).not.toHaveBeenCalled();
  });
});
