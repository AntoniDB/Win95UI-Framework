import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Badge, ImageList, Pagination, Rating, Skeleton, Timeline } from '../src';
import { pageEntries } from '../src/components/Pagination/pages';

describe('Badge', () => {
  it('is still a label that can be removed', () => {
    const onDelete = vi.fn();
    const { container } = render(<Badge onDelete={onDelete}>sql</Badge>);
    expect((container.firstChild as Element).className).toBe('w95-badge');
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  it('counts on the corner of its children', () => {
    const { container, rerender } = render(<Badge badgeContent={5}>icon</Badge>);
    const text = () => container.textContent;
    expect(text()).toBe('icon5');
    rerender(<Badge badgeContent={120}>icon</Badge>);
    expect(text()).toBe('icon99+');
    rerender(<Badge badgeContent={1000} max={999}>icon</Badge>);
    expect(text()).toBe('icon999+');
    rerender(<Badge badgeContent={0} showZero>icon</Badge>);
    expect(text()).toBe('icon0');
    // without a counter it does not turn into a label
    for (const empty of [0, undefined, null, '', false]) {
      rerender(<Badge badgeContent={empty}>icon</Badge>);
      expect(text()).toBe('icon');
      expect((container.firstChild as Element).className).toBe('w95-badge-anchor');
    }
    rerender(<Badge dot>icon</Badge>);
    expect(container.querySelector('.w95-badge-anchor__dot')).not.toBeNull();
    rerender(<Badge dot={false}>icon</Badge>);
    expect(container.querySelector('.w95-badge-anchor__dot')).toBeNull();
  });
});

it('Skeleton draws lines or a block that screen readers skip', () => {
  const { container, rerender } = render(<Skeleton lines={3} width={200} />);
  const root = container.firstChild as HTMLElement;
  expect(root.getAttribute('aria-hidden')).toBe('true');
  expect(root.style.width).toBe('200px');
  expect(Array.from(root.children, (l) => (l as HTMLElement).style.width)).toEqual(['', '', '60%']);
  rerender(<Skeleton variant="rect" height={80} animated={false} />);
  expect((root.firstChild as HTMLElement).style.height).toBe('80px');
  expect(root.className).toBe('w95-skeleton');
});

describe('Rating', () => {
  it('chooses, clears and moves with the arrows', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Rating aria-label="Quality" defaultValue={2} onChange={onChange} />);
    expect(screen.getByRole('radiogroup', { name: 'Quality' })).toBeTruthy();
    const star = (n: number) => screen.getByRole<HTMLInputElement>('radio', { name: `${n} of 5` });
    expect(star(2).checked).toBe(true);
    await user.click(star(4));
    expect(onChange).toHaveBeenLastCalledWith(4);
    expect(star(4).checked).toBe(true);
    await user.click(star(4));
    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(screen.queryByRole('radio', { checked: true })).toBeNull();
    await user.click(star(3));
    await user.keyboard('{ArrowRight}');
    expect(onChange).toHaveBeenLastCalledWith(4);
    await user.keyboard('{Delete}{Delete}');
    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(onChange).toHaveBeenCalledTimes(5);
  });

  it('does not change by itself when controlled, nor when disabled', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { rerender } = render(<Rating value={null} onChange={onChange} />);
    await user.click(screen.getByRole('radio', { name: '3 of 5' }));
    expect(onChange).toHaveBeenCalledWith(3);
    expect(screen.queryByRole('radio', { checked: true })).toBeNull();
    rerender(<Rating value={null} onChange={onChange} disabled />);
    await user.click(screen.getByRole('radio', { name: '3 of 5' }));
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('has half stars, and is part of a form', () => {
    const { container } = render(<form><Rating precision={0.5} max={3} name="stars" defaultValue={1.5} /></form>);
    expect(screen.getAllByRole('radio')).toHaveLength(6);
    expect(new FormData(container.querySelector('form')!).get('stars')).toBe('1.5');
    const fills = Array.from(container.querySelectorAll<HTMLElement>('.w95-rating__filled'), (f) => f.style.width);
    expect(fills).toEqual(['100%', '50%']);
  });

  it('shows any value when it is read-only', () => {
    const { rerender } = render(<Rating readOnly value={3.7} aria-label="Average" />);
    expect(screen.getByRole('img', { name: 'Average: 3.7 of 5' })).toBeTruthy();
    expect(screen.queryByRole('radio')).toBeNull();
    rerender(<Rating readOnly value={null} labels={{ empty: 'Sin valorar' }} />);
    expect(screen.getByRole('img', { name: 'Sin valorar' })).toBeTruthy();
  });
});

describe('Pagination', () => {
  const entries = (...args: Parameters<typeof pageEntries>) =>
    pageEntries(...args).map((e) => (typeof e === 'number' ? e : '.')).join(' ');

  it('hides the pages far from the current one', () => {
    expect(entries(1, 20, 1, 1)).toBe('1 2 3 4 5 . 20');
    expect(entries(4, 20, 1, 1)).toBe('1 2 3 4 5 . 20');
    expect(entries(5, 20, 1, 1)).toBe('1 . 4 5 6 . 20');
    expect(entries(10, 20, 1, 1)).toBe('1 . 9 10 11 . 20');
    expect(entries(20, 20, 1, 1)).toBe('1 . 16 17 18 19 20');
    expect(entries(10, 20, 2, 2)).toBe('1 2 . 8 9 10 11 12 . 19 20');
    expect(entries(5, 9, 0, 0)).toBe('. 5 .');
    for (const count of [1, 2, 5, 7]) {
      for (let page = 1; page <= count; page++) {
        expect(entries(page, count, 1, 1)).toBe(Array.from({ length: count }, (_, i) => i + 1).join(' '));
      }
    }
  });

  it('always has the same number of entries, however many pages', () => {
    for (let page = 1; page <= 50; page++) expect(pageEntries(page, 50, 1, 1)).toHaveLength(7);
    const start = performance.now();
    pageEntries(5_000_000, 10_000_000, 1, 1);
    expect(performance.now() - start).toBeLessThan(50);
  });

  const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name });

  it('goes to a page, and stays inside the limits', () => {
    const onPageChange = vi.fn();
    render(<Pagination count={3} onPageChange={onPageChange} />);
    fireEvent.click(button('Previous page'));
    fireEvent.click(button('Page 1'));
    expect(onPageChange).not.toHaveBeenCalled();
    fireEvent.click(button('Page 3'));
    expect(onPageChange).toHaveBeenLastCalledWith(3);
    expect(button('Page 3').getAttribute('aria-current')).toBe('page');
    // it can keep the focus
    expect(button('Next page').disabled).toBe(false);
    expect(button('Next page').getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(button('Next page'));
    expect(onPageChange).toHaveBeenCalledTimes(1);
  });

  it('works without knowing the total', () => {
    const onPageChange = vi.fn();
    const { container, rerender } = render(<Pagination page={4} hasNextPage onPageChange={onPageChange} />);
    expect(container.textContent).toContain('Page 4');
    expect(screen.getAllByRole('button')).toHaveLength(2);
    fireEvent.click(button('Next page'));
    expect(onPageChange).toHaveBeenCalledWith(5);
    rerender(<Pagination page={5} hasNextPage={false} onPageChange={onPageChange} />);
    fireEvent.click(button('Next page'));
    expect(onPageChange).toHaveBeenCalledTimes(1);
  });

  it('counts rows, and keeps the first one in view when the size changes', () => {
    const onPageChange = vi.fn();
    const onPageSizeChange = vi.fn();
    const { container } = render(
      <Pagination
        total={95}
        defaultPage={4}
        defaultPageSize={10}
        pageSizeOptions={[10, 25, 50]}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />
    );
    expect(container.textContent).toContain('31-40 of 95');
    fireEvent.change(screen.getByLabelText('Rows per page'), { target: { value: '25' } });
    expect(onPageSizeChange).toHaveBeenCalledWith(25);
    expect(onPageChange).toHaveBeenCalledWith(2);
    expect(container.textContent).toContain('26-50 of 95');
    fireEvent.click(button('Page 4'));
    expect(container.textContent).toContain('76-95 of 95');
  });

  it('copes with no rows and with a page that no longer exists', () => {
    const { container, rerender } = render(<Pagination total={0} />);
    expect(container.textContent).toContain('0-0 of 0');
    expect(button('Page 1').getAttribute('aria-current')).toBe('page');
    rerender(<Pagination total={15} page={9} labels={{ range: (a, b, n) => `${a} a ${b} de ${n}` }} />);
    expect(button('Page 2').getAttribute('aria-current')).toBe('page');
    expect(container.textContent).toContain('11 a 15 de 15');
  });
});

it('Timeline is an ordered list that names each status', () => {
  render(
    <Timeline
      align="alternate"
      labels={{ error: 'Fallo' }}
      items={[
        { id: 'a', title: 'Created', time: '10:00', status: 'success' },
        { id: 'b', title: 'Migrated', content: <p>3 tables</p>, status: 'error' },
        { id: 'c', title: 'Closed', icon: '*' },
      ]}
    />
  );
  const items = screen.getAllByRole('listitem');
  expect(items.map((i) => i.textContent)).toEqual(['10:00Created', 'Migrated3 tables', '*Closed']);
  expect(screen.getByRole('img', { name: 'Success' })).toBeTruthy();
  expect(screen.getByRole('img', { name: 'Fallo' })).toBeTruthy();
});

describe('ImageList', () => {
  const items = Array.from({ length: 7 }, (_, i) => ({ id: `i${i}`, src: `/${i}.png`, alt: `Photo ${i}` }));

  it('is a plain list unless something can be selected', () => {
    render(<ImageList items={items} />);
    expect(screen.getAllByRole('listitem')).toHaveLength(7);
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(screen.getByAltText('Photo 1').getAttribute('loading')).toBe('lazy');
  });

  it('selects and opens with the mouse and the keyboard, in rows and columns', () => {
    const onSelect = vi.fn();
    const onOpen = vi.fn();
    render(<ImageList items={items} columns={3} onSelect={onSelect} onOpen={onOpen} />);
    const options = screen.getAllByRole('option');
    const press = (key: string) => fireEvent.keyDown(document.activeElement!, { key });
    expect(options.map((o) => o.tabIndex)).toEqual([0, -1, -1, -1, -1, -1, -1]);
    fireEvent.click(options[1]);
    options[1].focus();
    expect(onSelect).toHaveBeenLastCalledWith('i1');
    press('ArrowDown');
    expect(onSelect).toHaveBeenLastCalledWith('i4');
    expect(document.activeElement).toBe(options[4]);
    press('ArrowDown'); // nothing below
    press('ArrowRight');
    press('ArrowRight');
    press('ArrowUp');
    expect(onSelect).toHaveBeenLastCalledWith('i3');
    press('End');
    press('Enter');
    expect(onOpen).toHaveBeenLastCalledWith('i6');
    fireEvent.doubleClick(options[0]);
    expect(onOpen).toHaveBeenLastCalledWith('i0');
    expect(options[6].getAttribute('aria-selected')).toBe('true');
  });

  it('shows a mark for images that do not load, until they change', () => {
    const { rerender } = render(<ImageList items={[items[0]]} />);
    fireEvent.error(screen.getByAltText('Photo 0'));
    expect(screen.getByRole('img', { name: 'Photo 0' }).tagName).toBe('SPAN');
    rerender(<ImageList items={[{ ...items[0], src: '/other.png' }]} />);
    expect(screen.getByRole('img', { name: 'Photo 0' }).tagName).toBe('IMG');
  });
});
