import { useId, useRef, useState } from 'react';
import type { KeyboardEvent, MouseEvent } from 'react';
import { cx } from '../../utils';
import { useIsoLayoutEffect } from '../../internal/useIsoLayoutEffect';
import { TextField } from '../TextField';
import { transferListClasses as c } from './TransferList.styles';
import type { TransferListItem } from './TransferList.types';

export interface PaneProps {
  title: string;
  /** in view, already filtered */
  items: TransferListItem[];
  total: number;
  selected: ReadonlySet<string>;
  onSelect: (ids: string[]) => void;
  /** double click or Enter */
  onMove: (ids: string[]) => void;
  /** undefined: it has no search box */
  search?: string;
  onSearch: (text: string) => void;
  searchLabel: string;
  height: number | string;
  disabled: boolean;
}

/** One of the lists: several items can be selected, with Ctrl and Shift as in Windows. */
export function Pane(props: PaneProps) {
  const { title, items, total, selected, onSelect, onMove, search, onSearch, searchLabel, height, disabled } = props;
  const id = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  /** where a selection with Shift starts */
  const anchorId = useRef<string | null>(null);
  const indexOf = (itemId: string | null) => items.findIndex((item) => item.id === itemId);
  const active = indexOf(activeId);

  useIsoLayoutEffect(() => {
    const list = listRef.current;
    const option = active < 0 ? null : (list?.children[active] as HTMLElement | undefined);
    if (!list || !option) return;
    const top = option.offsetTop - list.clientTop;
    if (top < list.scrollTop) list.scrollTop = top;
    else if (top + option.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTop = top + option.offsetHeight - list.clientHeight;
    }
  }, [active]);

  const isEnabled = (item: TransferListItem) => !item.disabled;
  const rangeTo = (index: number) => {
    const from = Math.max(0, indexOf(anchorId.current));
    return items.slice(Math.min(from, index), Math.max(from, index) + 1).filter(isEnabled).map((item) => item.id);
  };
  const toggled = (itemId: string) => {
    const next = new Set(selected);
    if (!next.delete(itemId)) next.add(itemId);
    return [...next];
  };

  const press = (e: MouseEvent, index: number) => {
    if (disabled || items[index].disabled) return;
    const itemId = items[index].id;
    setActiveId(itemId);
    if (e.shiftKey) {
      onSelect(rangeTo(index));
      return;
    }
    anchorId.current = itemId;
    onSelect(e.ctrlKey || e.metaKey ? toggled(itemId) : [itemId]);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (disabled || !items.length || e.altKey) return;
    const isCtrl = e.ctrlKey || e.metaKey;
    const enabled = items.map((item, i) => (item.disabled ? -1 : i)).filter((i) => i >= 0);
    const goTo = (index: number | undefined) => {
      if (index === undefined) return;
      const itemId = items[index].id;
      setActiveId(itemId);
      if (e.shiftKey) onSelect(rangeTo(index));
      else if (!isCtrl) {
        anchorId.current = itemId;
        onSelect([itemId]);
      }
    };
    if (e.key === 'ArrowDown') goTo(enabled.find((i) => i > active));
    else if (e.key === 'ArrowUp') goTo(active < 0 ? enabled[enabled.length - 1] : enabled.filter((i) => i < active).pop());
    else if (e.key === 'Home') goTo(enabled[0]);
    else if (e.key === 'End') goTo(enabled[enabled.length - 1]);
    else if (isCtrl && e.key.toLowerCase() === 'a') onSelect(enabled.map((i) => items[i].id));
    else if (e.key === ' ' && active >= 0) {
      anchorId.current = items[active].id;
      onSelect(toggled(items[active].id));
    } else if (e.key === 'Enter' && selected.size) onMove([...selected]);
    else return;
    e.preventDefault();
  };

  return (
    <div className={c.pane}>
      <span id={`${id}-title`} className={c.title}>
        {title} ({search && items.length !== total ? `${items.length}/${total}` : total})
      </span>
      {search !== undefined && (
        <TextField
          fullWidth
          type="search"
          className={c.search}
          value={search}
          disabled={disabled}
          placeholder={searchLabel}
          aria-label={`${searchLabel}: ${title}`}
          onChange={(e) => onSearch(e.target.value)}
        />
      )}
      <ul
        ref={listRef}
        role="listbox"
        aria-multiselectable="true"
        aria-labelledby={`${id}-title`}
        aria-disabled={disabled || undefined}
        aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined}
        tabIndex={disabled ? -1 : 0}
        className={c.list}
        style={{ height }}
        onKeyDown={onKeyDown}
      >
        {items.map((item, i) => (
          <li
            key={item.id}
            id={`${id}-${i}`}
            role="option"
            aria-selected={selected.has(item.id)}
            aria-disabled={item.disabled || undefined}
            className={cx(
              c.item,
              selected.has(item.id) && c.itemSelected,
              i === active && c.itemActive,
              (disabled || item.disabled) && c.itemDisabled
            )}
            onClick={(e) => press(e, i)}
            onDoubleClick={() => !disabled && !item.disabled && onMove([item.id])}
          >
            {item.icon && <span className={c.icon} aria-hidden="true">{item.icon}</span>}
            {item.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
