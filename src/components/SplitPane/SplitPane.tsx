import { Children, Fragment, forwardRef, isValidElement, useEffect, useId, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent, PointerEvent } from 'react';
import { cx } from '../../utils';
import { useMergedRef } from '../../internal/useMergedRef';
import { moveDivider, normalizeSizes, stepDivider, togglePane, toggleTarget } from './resize';
import type { PaneLimits } from './resize';
import { splitPaneClasses as c } from './SplitPane.styles';
import type { SplitPaneProps } from './SplitPane.types';

const STEP = 2;
const BIG_STEP = 10;

export const SplitPane = forwardRef<HTMLDivElement, SplitPaneProps>(function SplitPane(
  {
    direction = 'horizontal',
    sizes: sizesProp,
    defaultSizes,
    onSizesChange,
    minSizes,
    collapsible = false,
    dividerLabel = 'Resize panes',
    className,
    children,
    ...rest
  },
  ref
) {
  const panes = Children.toArray(children);
  const count = panes.length;
  const horizontal = direction === 'horizontal';
  const [internal, setInternal] = useState(defaultSizes);
  const sizes = normalizeSizes(sizesProp ?? internal, count);
  const [available, setAvailable] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const setRoot = useMergedRef(ref, rootRef);
  const baseId = useId();
  const drag = useRef<{ index: number; start: number; space: number; sizes: number[] } | null>(null);
  const lastOpen = useRef<Record<number, number>>({});

  const paneElements = () =>
    Array.from(rootRef.current?.children ?? []).filter((el) => el.classList.contains(c.pane)) as HTMLElement[];

  /** real pane sizes in px: they differ from `sizes` while a minimum is being enforced */
  const measure = () => paneElements().map((el) => el.getBoundingClientRect()[horizontal ? 'width' : 'height']);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const update = () => setAvailable(measure().reduce((a, b) => a + b, 0));
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(update);
    observer.observe(root);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [horizontal, count]);

  const canCollapse = panes.map((_, i) => (Array.isArray(collapsible) ? !!collapsible[i] : collapsible));
  const limitsFor = (space: number): PaneLimits => ({
    min: panes.map((_, i) => (space > 0 ? ((minSizes?.[i] ?? 0) * 100) / space : 0)),
    collapsible: canCollapse,
  });
  const limits = limitsFor(available);

  /** `from` holds the sizes to come back to if a pane ends up collapsed */
  const commit = (next: number[], from: number[]) => {
    next.forEach((size, i) => {
      if (size === 0 && from[i] > 0) lastOpen.current[i] = from[i];
    });
    if (next === from || next.every((size, i) => size === sizes[i])) return;
    if (sizesProp === undefined) setInternal(next);
    onSizesChange?.(next);
  };

  /** current sizes as laid out, so a move starts exactly where the divider is */
  const currentSizes = () => {
    const px = measure();
    return px.reduce((a, b) => a + b, 0) > 0 ? normalizeSizes(px, count) : sizes;
  };

  const toggle = (index: number) => {
    const pane = toggleTarget(sizes, index, canCollapse);
    if (pane < 0) return;
    const pair = sizes[index] + sizes[index + 1];
    const current = currentSizes();
    commit(togglePane(current, index, pane, lastOpen.current[pane] ?? pair / 2, limits), current);
  };

  const onPointerDown = (index: number) => (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const space = measure().reduce((a, b) => a + b, 0);
    if (!space) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { index, start: horizontal ? e.clientX : e.clientY, space, sizes: currentSizes() };
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const delta = (((horizontal ? e.clientX : e.clientY) - d.start) * 100) / d.space;
    if (delta === 0) return;
    commit(moveDivider(d.sizes, d.index, d.sizes[d.index] + delta, limitsFor(d.space)), d.sizes);
  };
  const endDrag = () => {
    drag.current = null;
  };

  const onKeyDown = (index: number) => (e: KeyboardEvent<HTMLDivElement>) => {
    const current = currentSizes();
    const step = e.shiftKey ? BIG_STEP : STEP;
    const total = current[index] + current[index + 1];
    let next: number[];
    if (e.key === (horizontal ? 'ArrowLeft' : 'ArrowUp')) next = stepDivider(current, index, -step, limits);
    else if (e.key === (horizontal ? 'ArrowRight' : 'ArrowDown')) next = stepDivider(current, index, step, limits);
    else if (e.key === 'Home') next = moveDivider(current, index, limits.min[index], limits);
    else if (e.key === 'End') next = moveDivider(current, index, total - limits.min[index + 1], limits);
    else if (e.key === 'Enter') {
      e.preventDefault();
      toggle(index);
      return;
    } else return;
    e.preventDefault();
    commit(next, current);
  };

  const paneStyle = (i: number): CSSProperties => ({
    flex: `${sizes[i]} 1 0px`,
    [horizontal ? 'minWidth' : 'minHeight']: sizes[i] === 0 ? 0 : minSizes?.[i] ?? 0,
  });

  return (
    <div ref={setRoot} className={cx(c.root, horizontal ? c.horizontal : c.vertical, className)} {...rest}>
      {panes.map((pane, i) => (
        <Fragment key={isValidElement(pane) && pane.key !== null ? pane.key : i}>
          {i > 0 && (
            <div
              role="separator"
              tabIndex={0}
              aria-label={dividerLabel}
              aria-orientation={horizontal ? 'vertical' : 'horizontal'}
              aria-controls={`${baseId}-pane-${i - 1}`}
              aria-valuenow={Math.round(sizes[i - 1])}
              aria-valuemin={canCollapse[i - 1] ? 0 : Math.round(limits.min[i - 1])}
              aria-valuemax={Math.round(sizes[i - 1] + sizes[i] - (canCollapse[i] ? 0 : limits.min[i]))}
              className={c.divider}
              onPointerDown={onPointerDown(i - 1)}
              onPointerMove={onPointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              onLostPointerCapture={endDrag}
              onDoubleClick={() => toggle(i - 1)}
              onKeyDown={onKeyDown(i - 1)}
            />
          )}
          <div
            id={`${baseId}-pane-${i}`}
            className={cx(c.pane, sizes[i] === 0 && c.paneCollapsed)}
            style={paneStyle(i)}
          >
            {pane}
          </div>
        </Fragment>
      ))}
    </div>
  );
});
