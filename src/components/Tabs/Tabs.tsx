import { forwardRef, useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { cx } from '../../utils';
import { tabsClasses as c } from './Tabs.styles';
import type { TabItem, TabsProps } from './Tabs.types';

/** Enabled tab closest to `index`: the one that took its place, then the ones before it. */
function neighbour(tabs: TabItem[], index: number): TabItem | undefined {
  return [...tabs.slice(index), ...tabs.slice(0, index).reverse()].find((t) => !t.disabled) ?? tabs[0];
}

export const Tabs = forwardRef<HTMLDivElement, TabsProps>(function Tabs(
  {
    tabs,
    value,
    defaultValue,
    onChange,
    onClose,
    onAdd,
    fill = false,
    keepMounted = false,
    className,
    ...rest
  },
  ref
) {
  const [internal, setInternal] = useState<string>(defaultValue ?? tabs[0]?.id ?? '');
  const lastIndex = useRef(0);
  // uncontrolled and the selected tab is gone (closed): move to the one next to it
  const selected =
    value ?? (tabs.some((t) => t.id === internal) ? internal : neighbour(tabs, lastIndex.current)?.id ?? '');
  const baseId = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const closing = useRef<string | null>(null);
  const [overflow, setOverflow] = useState(false);

  const tabElement = (id: string) =>
    Array.from(listRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]') ?? []).find(
      (el) => el.id === `${baseId}-tab-${id}`
    );

  const select = (id: string) => {
    if (value === undefined) setInternal(id);
    onChange?.(id);
  };

  const close = (id: string) => {
    closing.current = id;
    onClose?.(id);
  };

  useEffect(() => {
    const index = tabs.findIndex((t) => t.id === selected);
    if (index >= 0) lastIndex.current = index;
    if (value === undefined && selected !== internal) setInternal(selected);
  }, [tabs, selected, value, internal]);

  // the closed tab may take the focus with it: hand it to the selected one
  useEffect(() => {
    if (closing.current === null || tabs.some((t) => t.id === closing.current)) return;
    closing.current = null;
    if (!document.activeElement || document.activeElement === document.body) tabElement(selected)?.focus();
  });

  // watching the tabs too catches label changes
  const ids = tabs.map((t) => t.id).join('\n');
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const measure = () => setOverflow(list.scrollWidth > list.clientWidth + 1);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    Array.from(list.children).forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [ids]);

  useEffect(() => {
    const list = listRef.current;
    const item = tabElement(selected)?.parentElement;
    if (!list || !item) return;
    // not scrollIntoView: it would scroll the page as well
    const left = item.offsetLeft;
    const right = left + item.offsetWidth;
    if (left < list.scrollLeft) list.scrollLeft = left;
    else if (right > list.scrollLeft + list.clientWidth) list.scrollLeft = right - list.clientWidth;
  }, [selected, ids, overflow]);

  const scroll = (direction: 1 | -1) => {
    const list = listRef.current;
    if (list) list.scrollLeft += direction * Math.max(60, list.clientWidth / 2);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Delete') {
      const current = tabs.find((t) => t.id === selected);
      if (!current?.closable || current.disabled) return;
      e.preventDefault();
      close(current.id);
      return;
    }
    const enabled = tabs.filter((t) => !t.disabled);
    const idx = enabled.findIndex((t) => t.id === selected);
    let next = -1;
    if (e.key === 'ArrowRight') next = (idx + 1) % enabled.length;
    else if (e.key === 'ArrowLeft') next = (idx - 1 + enabled.length) % enabled.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = enabled.length - 1;
    if (next >= 0 && enabled[next]) {
      e.preventDefault();
      select(enabled[next].id);
      tabElement(enabled[next].id)?.focus();
    }
  };

  const isMounted = (id: string) => keepMounted || id === selected;

  return (
    <div ref={ref} className={cx(c.root, fill && c.fill, className)} {...rest}>
      <div className={c.bar}>
        <div ref={listRef} role="tablist" className={c.list} onKeyDown={onKeyDown}>
          {tabs.map((t) => {
            const isSel = t.id === selected;
            return (
              <div
                key={t.id}
                role="presentation"
                className={cx(c.item, isSel && c.itemSelected)}
                // middle click: keep the browser from starting its autoscroll
                onMouseDown={t.closable ? (e) => { if (e.button === 1) e.preventDefault(); } : undefined}
                onAuxClick={t.closable ? (e) => { if (e.button === 1) close(t.id); } : undefined}
              >
                <button
                  id={`${baseId}-tab-${t.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isSel}
                  aria-controls={isMounted(t.id) ? `${baseId}-panel-${t.id}` : undefined}
                  tabIndex={isSel ? 0 : -1}
                  disabled={t.disabled}
                  className={cx(c.tab, 'w95-focusable', isSel && c.tabSelected, t.closable && c.tabClosable)}
                  onClick={() => select(t.id)}
                >
                  {t.label}
                  {t.dirty && <> <span className={c.dirty} role="img" aria-label="Unsaved changes">{'\u25CF'}</span></>}
                </button>
                {t.closable && (
                  <button
                    type="button"
                    className={c.close}
                    tabIndex={-1}
                    aria-label={typeof t.label === 'string' ? `Close ${t.label}` : 'Close'}
                    onClick={() => close(t.id)}
                  >
                    {'\u00D7'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
        {overflow && (
          <>
            <button type="button" className={c.button} tabIndex={-1} aria-label="Scroll tabs left" onClick={() => scroll(-1)}>
              {'\u25C4'}
            </button>
            <button type="button" className={c.button} tabIndex={-1} aria-label="Scroll tabs right" onClick={() => scroll(1)}>
              {'\u25BA'}
            </button>
          </>
        )}
        {onAdd && (
          <button type="button" className={cx(c.button, 'w95-focusable')} aria-label="New tab" onClick={onAdd}>+</button>
        )}
      </div>
      {tabs.filter((t) => isMounted(t.id)).map((t) => (
        <div
          key={t.id}
          id={`${baseId}-panel-${t.id}`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-${t.id}`}
          className={c.panel}
          tabIndex={0}
          hidden={t.id !== selected}
        >
          {t.content}
        </div>
      ))}
      {!tabs.some((t) => t.id === selected) && <div className={c.panel} />}
    </div>
  );
});
