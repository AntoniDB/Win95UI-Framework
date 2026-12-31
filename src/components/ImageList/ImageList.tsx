import { forwardRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { cx } from '../../utils';
import { useControlled } from '../../internal/useControlled';
import { imageListClasses as c } from './ImageList.styles';
import type { ImageListProps } from './ImageList.types';

function Thumbnail({ src, alt, fit }: { src: string; alt: string; fit: 'contain' | 'cover' }) {
  const [isBroken, setBroken] = useState(false);
  if (isBroken) {
    return (
      <span className={c.broken} role={alt ? 'img' : undefined} aria-label={alt || undefined} title={alt || undefined}>
        <svg width="16" height="16" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
          <path d="M.5 .5H15.5V15.5H.5Z" fill="var(--w95-white)" stroke="var(--w95-gray)" />
          <path d="M4 4L12 12M12 4L4 12" stroke="#FF0000" strokeWidth="2" />
        </svg>
      </span>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      draggable={false}
      className={c.image}
      style={{ objectFit: fit }}
      onError={() => setBroken(true)}
    />
  );
}

export const ImageList = forwardRef<HTMLUListElement, ImageListProps>(function ImageList(
  {
    items,
    columns,
    minColumnWidth = 100,
    gap = 8,
    ratio = 1,
    fit = 'contain',
    selectedId,
    defaultSelectedId,
    onSelect,
    onOpen,
    className,
    style,
    onKeyDown,
    ...rest
  },
  ref
) {
  const isSelectable = !!(onSelect || onOpen) || selectedId !== undefined || defaultSelectedId !== undefined;
  const [selected, setSelected] = useControlled<string | undefined>(selectedId, defaultSelectedId);

  const select = (id: string) => {
    if (id === selected) return;
    setSelected(id);
    onSelect?.(id);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    onKeyDown?.(e);
    if (!isSelectable || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    const options = Array.from(e.currentTarget.children) as HTMLElement[];
    const index = options.indexOf(e.target as HTMLElement);
    if (index < 0) return; // a control inside a title
    const perRow = columns ?? options.filter((o) => o.offsetTop === options[0].offsetTop).length;
    const moves: Record<string, number> = {
      ArrowLeft: index - 1,
      ArrowRight: index + 1,
      ArrowUp: index - perRow,
      ArrowDown: index + perRow,
      Home: 0,
      End: options.length - 1,
    };
    if (e.key === 'Enter') onOpen?.(items[index].id);
    else if (e.key === ' ') select(items[index].id);
    else if (e.key in moves) {
      const next = moves[e.key];
      if (options[next]) {
        options[next].focus();
        select(items[next].id);
      }
    } else return;
    e.preventDefault();
  };

  const focusable = items.some((item) => item.id === selected) ? selected : items[0]?.id;

  return (
    <ul
      ref={ref}
      role={isSelectable ? 'listbox' : undefined}
      className={cx(c.root, className)}
      style={{
        gap,
        gridTemplateColumns: columns
          ? `repeat(${columns}, minmax(0, 1fr))`
          : `repeat(auto-fill, minmax(min(${minColumnWidth}px, 100%), 1fr))`,
        ...style,
      }}
      onKeyDown={handleKeyDown}
      {...rest}
    >
      {items.map((item) => {
        const isSelected = isSelectable && item.id === selected;
        return (
          <li
            key={item.id}
            className={cx(c.item, isSelected && c.itemSelected)}
            {...(isSelectable && {
              role: 'option',
              'aria-selected': isSelected,
              tabIndex: item.id === focusable ? 0 : -1,
              onClick: () => select(item.id),
              onDoubleClick: () => onOpen?.(item.id),
            })}
          >
            <span className={c.frame} style={{ aspectRatio: ratio }}>
              <Thumbnail key={item.src} src={item.src} alt={item.alt} fit={fit} />
            </span>
            {item.title != null && <span className={c.title}>{item.title}</span>}
            {item.subtitle != null && <span className={c.subtitle}>{item.subtitle}</span>}
          </li>
        );
      })}
    </ul>
  );
});
