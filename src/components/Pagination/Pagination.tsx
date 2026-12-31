import { forwardRef } from 'react';
import { Select } from '../Select';
import { cx } from '../../utils';
import { useControlled } from '../../internal/useControlled';
import { pageEntries } from './pages';
import { paginationClasses as c } from './Pagination.styles';
import type { PaginationLabels, PaginationProps } from './Pagination.types';

const LABELS: PaginationLabels = {
  navigation: 'Pagination',
  previous: 'Previous page',
  next: 'Next page',
  page: (page) => `Page ${page}`,
  pageSize: 'Rows per page',
  range: (from, to, total) => `${from}-${to} of ${total}`,
};

export const Pagination = forwardRef<HTMLElement, PaginationProps>(function Pagination(
  {
    page: pageProp,
    defaultPage = 1,
    onPageChange,
    count: countProp,
    total,
    pageSize: pageSizeProp,
    defaultPageSize,
    pageSizeOptions,
    onPageSizeChange,
    hasNextPage = true,
    siblingCount = 1,
    boundaryCount = 1,
    disabled = false,
    labels,
    className,
    ...rest
  },
  ref
) {
  const text = { ...LABELS, ...labels };
  const [asked, setPage] = useControlled(pageProp, defaultPage);
  const [pageSize, setPageSize] = useControlled(pageSizeProp, defaultPageSize ?? pageSizeOptions?.[0] ?? 10);

  const count = countProp ?? (total === undefined ? undefined : Math.ceil(total / pageSize));
  const last = count === undefined ? Infinity : Math.max(1, count);
  // rows may have been deleted since the page was chosen
  const page = Math.max(1, Math.min(asked, last));
  const canGoNext = count === undefined ? hasNextPage : page < last;

  const goTo = (next: number) => {
    if (next === page) return;
    setPage(next);
    onPageChange?.(next);
  };

  const resize = (size: number) => {
    setPageSize(size);
    onPageSizeChange?.(size);
    goTo(Math.floor(((page - 1) * pageSize) / size) + 1); // keeps the first row in view
  };

  // aria-disabled instead of disabled: the button would lose the focus on reaching the end
  const step = (label: string, glyph: string, by: 1 | -1, enabled: boolean) => (
    <button
      type="button"
      className={cx(c.button, 'w95-focusable')}
      aria-label={label}
      title={label}
      disabled={disabled}
      aria-disabled={!enabled || undefined}
      onClick={() => enabled && goTo(page + by)}
    >
      {glyph}
    </button>
  );

  return (
    <nav ref={ref} aria-label={text.navigation} className={cx(c.root, className)} {...rest}>
      <div className={c.pages}>
        {step(text.previous, '\u25C4', -1, page > 1)}
        {count === undefined ? (
          <span className={c.text} aria-live="polite">{text.page(page)}</span>
        ) : (
          pageEntries(page, last, siblingCount, boundaryCount).map((entry) =>
            typeof entry === 'number' ? (
              <button
                key={entry}
                type="button"
                className={cx(c.button, 'w95-focusable', entry === page && c.current)}
                aria-label={text.page(entry)}
                aria-current={entry === page ? 'page' : undefined}
                disabled={disabled}
                onClick={() => goTo(entry)}
              >
                {entry}
              </button>
            ) : (
              <span key={entry} className={c.gap} aria-hidden="true">...</span>
            )
          )
        )}
        {step(text.next, '\u25BA', 1, canGoNext)}
      </div>
      {pageSizeOptions && (
        <label className={c.size}>
          {text.pageSize}
          <Select
            value={String(pageSize)}
            disabled={disabled}
            options={[...new Set([...pageSizeOptions, pageSize])]
              .sort((a, b) => a - b)
              .map((size) => ({ value: String(size), label: String(size) }))}
            onChange={(e) => resize(Number(e.target.value))}
          />
        </label>
      )}
      {total !== undefined && (
        <span className={c.text}>
          {text.range(total === 0 ? 0 : (page - 1) * pageSize + 1, Math.min(page * pageSize, total), total)}
        </span>
      )}
    </nav>
  );
});
