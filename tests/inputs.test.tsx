import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, useState } from 'react';
import { Autocomplete, Dialog, NumberField, TransferList, Transition } from '../src';
import type { AutocompleteProps } from '../src';
import { parseNumber, round } from '../src/components/NumberField/number';

describe('NumberField', () => {
  it('reads commas and points', () => {
    const cases: [string, number | undefined][] = [
      ['12', 12], ['-1,5', -1.5], ['1.5', 1.5], [' .5 ', 0.5], ['1.234,56', 1234.56], ['1,234.56', 1234.56],
      ['1.234.567', 1234567], ['1,234,567.8', 1234567.8], ['1e3', 1000], ['1 000', 1000],
      ['', undefined], ['abc', undefined], ['1,2.3,4', undefined], ['-', undefined], ['1e999', undefined], ['0x10', undefined],
    ];
    for (const [text, value] of cases) expect([text, parseNumber(text)]).toEqual([text, value]);
    expect(round(1.005, 2)).toBe(1.01);
    expect(round(-2.5, 0)).toBe(-3);
    expect(Object.is(round(-0.2, 0), 0)).toBe(true);
    expect(round(1e-9, 2)).toBe(0);
  });

  it('tells the value when it is finished, inside the limits', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<NumberField label="Rows" min={10} max={100} onChange={onChange} />);
    const field = screen.getByRole<HTMLInputElement>('spinbutton', { name: 'Rows' });
    await user.type(field, '15');
    expect(onChange).not.toHaveBeenCalled();
    await user.keyboard('{Enter}');
    expect(onChange).toHaveBeenLastCalledWith(15);
    await user.clear(field);
    await user.type(field, '5000');
    await user.tab();
    expect(onChange).toHaveBeenLastCalledWith(100);
    expect(field.value).toBe('100');
    await user.type(field, 'zzz');
    await user.tab();
    expect(field.value).toBe('100');
    await user.clear(field);
    await user.tab();
    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(onChange).toHaveBeenCalledTimes(3);
  });

  it('moves with the keyboard without binary noise, and discards with Escape', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<NumberField aria-label="n" defaultValue={0.1} step={0.1} onChange={onChange} />);
    const field = screen.getByRole<HTMLInputElement>('spinbutton');
    await user.click(field);
    await user.keyboard('{ArrowUp}{ArrowUp}');
    expect(onChange).toHaveBeenLastCalledWith(0.3);
    await user.keyboard('{PageUp}');
    expect(onChange).toHaveBeenLastCalledWith(1.3);
    await user.clear(field);
    await user.keyboard('7{ArrowDown}');
    expect(onChange).toHaveBeenLastCalledWith(6.9);
    await user.keyboard('99{Escape}');
    expect(field.value).toBe('6.9');
    expect(onChange).toHaveBeenCalledTimes(4);
  });

  it('repeats while an arrow is held, and stops at the limit', () => {
    vi.useFakeTimers();
    try {
      const onChange = vi.fn();
      const Controlled = () => {
        const [n, setN] = useState<number | null>(0);
        return <NumberField aria-label="n" value={n} max={5} onChange={(v) => { onChange(v); setN(v); }} />;
      };
      render(<Controlled />);
      const up = screen.getByRole('button', { name: 'Increase' });
      fireEvent.pointerDown(up, { button: 0 });
      expect(onChange).toHaveBeenLastCalledWith(1);
      act(() => void vi.advanceTimersByTime(400));
      act(() => void vi.advanceTimersByTime(60));
      expect(onChange).toHaveBeenLastCalledWith(3);
      for (let i = 0; i < 20; i++) act(() => void vi.advanceTimersByTime(60));
      expect(onChange).toHaveBeenCalledTimes(5);
      expect(vi.getTimerCount()).toBe(0);
      fireEvent.pointerUp(window);
      const down = screen.getByRole('button', { name: 'Decrease' });
      fireEvent.pointerDown(down, { button: 0 });
      fireEvent.pointerUp(window);
      act(() => void vi.advanceTimersByTime(2000));
      expect(onChange).toHaveBeenCalledTimes(6);
    } finally {
      vi.useRealTimers();
    }
  });

  it('keeps its decimals, and what the app does not accept', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<NumberField aria-label="n" value={2} precision={2} error="Too low" />);
    const field = screen.getByRole<HTMLInputElement>('spinbutton');
    expect(field.value).toBe('2.00');
    expect(field.getAttribute('aria-describedby')).toBe(screen.getByRole('alert').id);
    await user.clear(field);
    await user.type(field, '3,456{Enter}');
    expect(field.value).toBe('2.00');
    rerender(<NumberField aria-label="n" value={null} readOnly />);
    await user.click(field);
    await user.keyboard('{ArrowUp}');
    expect(field.value).toBe('');
  });
});

describe('Transition', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());
  const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

  it('goes through its phases and tells when it ends', () => {
    const onEntered = vi.fn();
    const onExited = vi.fn();
    const ui = (isIn: boolean) => (
      <StrictMode>
        <Transition in={isIn} type="collapse" duration={100} unmountOnExit onEntered={onEntered} onExited={onExited}>text</Transition>
      </StrictMode>
    );
    const { container, rerender } = render(ui(false));
    const classes = () => (container.firstChild as Element | null)?.className.replace(/w95-transition/g, '').trim();
    expect(container.firstChild).toBeNull();
    rerender(ui(true));
    expect(classes()).toBe('--collapse --moving');
    wait(100);
    expect(classes()).toBe('--collapse');
    expect(onEntered).toHaveBeenCalledTimes(1);
    rerender(ui(false));
    expect(classes()).toBe('--collapse --out --moving');
    wait(50);
    rerender(ui(true)); // changes its mind half way
    wait(99);
    expect(onExited).not.toHaveBeenCalled();
    wait(1);
    expect(onEntered).toHaveBeenCalledTimes(2);
    rerender(ui(false));
    wait(100);
    expect(onExited).toHaveBeenCalledTimes(1);
    expect(container.firstChild).toBeNull();
  });

  it('only moves the first time with appear, and hides without unmounting', () => {
    const onEntered = vi.fn();
    const { container, rerender } = render(<Transition in onEntered={onEntered}>text</Transition>);
    wait(500);
    expect(onEntered).not.toHaveBeenCalled();
    rerender(<Transition in={false}>text</Transition>);
    wait(500);
    expect((container.firstChild as Element).className).toContain('--hidden');
    render(<Transition in appear onEntered={onEntered}>text</Transition>);
    wait(500);
    expect(onEntered).toHaveBeenCalledTimes(1);
  });
});

describe('TransferList', () => {
  const items = ['id', 'name', 'email', 'created', 'updated'].map((id) => ({ id, label: `Col ${id}`, disabled: id === 'id' }));
  const list = (name: RegExp) => screen.getByRole('listbox', { name });
  const names = (name: RegExp) => Array.from(list(name).children, (li) => li.textContent!.replace('Col ', ''));
  const option = (name: string) => screen.getByRole('option', { name: `Col ${name}` });
  const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

  it('moves what is selected, one or several', () => {
    const onChange = vi.fn();
    render(<TransferList items={items} defaultValue={['updated']} onChange={onChange} />);
    expect(names(/Available/)).toEqual(['id', 'name', 'email', 'created']);
    press('Add'); // nothing selected
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(option('created'));
    fireEvent.click(option('name'), { ctrlKey: true });
    press('Add');
    expect(onChange).toHaveBeenLastCalledWith(['updated', 'name', 'created']);
    fireEvent.click(option('updated'));
    fireEvent.click(option('created'), { shiftKey: true });
    press('Remove');
    expect(onChange).toHaveBeenLastCalledWith([]);
    press('Add all'); // the disabled one stays
    expect(names(/Available/)).toEqual(['id']);
    fireEvent.doubleClick(option('email'));
    expect(names(/Chosen/)).toEqual(['name', 'created', 'updated']);
    fireEvent.doubleClick(option('id'));
    expect(names(/Available/)).toEqual(['id', 'email']);
  });

  it('works with the keyboard', () => {
    const onChange = vi.fn();
    render(<TransferList items={items} onChange={onChange} />);
    const key = (k: string, more = {}) => fireEvent.keyDown(list(/Available/), { key: k, ...more });
    key('ArrowDown'); // skips the disabled one
    expect(option('name').getAttribute('aria-selected')).toBe('true');
    key('ArrowDown', { shiftKey: true });
    key('ArrowDown', { ctrlKey: true });
    key('ArrowDown', { ctrlKey: true });
    key(' ');
    key('Enter');
    expect(onChange).toHaveBeenLastCalledWith(['name', 'email', 'updated']);
    key('a', { ctrlKey: true });
    key('Enter');
    expect(names(/Available/)).toEqual(['id']);
  });

  it('changes the order of a block', () => {
    const onChange = vi.fn();
    render(<TransferList items={items} sortable defaultValue={['id', 'name', 'email', 'gone', 'created']} onChange={onChange} />);
    fireEvent.click(option('email'));
    fireEvent.click(option('created'), { shiftKey: true });
    press('Move up');
    expect(names(/Chosen/)).toEqual(['id', 'email', 'created', 'name']);
    expect(onChange).toHaveBeenLastCalledWith(['id', 'email', 'created', 'name', 'gone']);
    press('Move up');
    press('Move up');
    expect(names(/Chosen/)).toEqual(['email', 'created', 'id', 'name']);
    expect(onChange).toHaveBeenCalledTimes(2);
    press('Move down');
    expect(names(/Chosen/)).toEqual(['id', 'email', 'created', 'name']);
  });

  it('with a filter, moves only what is in view', () => {
    render(<TransferList items={[...items, { id: 'ó', label: 'Dirección' }]} searchable labels={{ search: 'Buscar' }} />);
    fireEvent.click(option('name'));
    fireEvent.change(screen.getByLabelText('Buscar: Available'), { target: { value: 'direccion' } });
    expect(names(/Available \(1\/6\)/)).toEqual(['Dirección']);
    press('Add'); // the selected one is hidden
    expect(names(/Chosen/)).toEqual([]);
    press('Add all');
    expect(names(/Chosen/)).toEqual(['Dirección']);
  });
});

describe('Autocomplete', () => {
  const fruits = ['Apple', 'Banana', 'Cherry', 'Peach', 'Melón'];
  const field = () => screen.getByRole<HTMLInputElement>('combobox');
  const shown = () => screen.queryAllByRole('option').map((o) => o.textContent!.replace('\u2713', ''));

  it('filters, moves and chooses with the keyboard', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Autocomplete label="Fruit" options={fruits} isOptionDisabled={(f) => f === 'Banana'} onChange={onChange} />);
    await user.click(field());
    expect(shown()).toEqual(fruits);
    await user.type(field(), 'melon');
    expect(shown()).toEqual(['Melón']);
    await user.keyboard('{Enter}');
    expect(onChange).toHaveBeenLastCalledWith('Melón');
    expect(field().value).toBe('Melón');
    expect(shown()).toEqual([]);
    // opening again shows them all, on the current one
    await user.keyboard('{ArrowDown}');
    expect(shown()).toEqual(fruits);
    expect(document.getElementById(field().getAttribute('aria-activedescendant')!)!.textContent).toBe('Melón');
    await user.keyboard('{PageUp}{ArrowDown}{Enter}'); // over the disabled one
    expect(onChange).toHaveBeenLastCalledWith('Cherry');
  });

  it('goes back to its value if the text is not an option, and clears when it is deleted', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Autocomplete options={fruits} defaultValue="Apple" onChange={onChange} />);
    await user.type(field(), 'zzz');
    expect(screen.getByRole('status').textContent).toBe('No matches');
    await user.tab();
    expect(field().value).toBe('Apple');
    expect(onChange).not.toHaveBeenCalled();
    await user.clear(field());
    await user.type(field(), 'peach'); // complete, so it counts
    await user.tab();
    expect(onChange).toHaveBeenLastCalledWith('Peach');
    await user.clear(field());
    await user.tab();
    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  it('accepts free text', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Autocomplete options={fruits} freeText onChange={onChange} />);
    await user.type(field(), 'app{Enter}'); // the text, not the first match
    expect(onChange).toHaveBeenLastCalledWith('app');
    await user.clear(field());
    await user.type(field(), 'an{ArrowDown}{Enter}');
    expect(onChange).toHaveBeenLastCalledWith('Banana');
    await user.clear(field());
    await user.type(field(), 'kiwi');
    expect(screen.queryByRole('status')).toBeNull();
    await user.tab();
    expect(onChange).toHaveBeenLastCalledWith('kiwi');
  });

  it('has several values, as objects', async () => {
    const user = userEvent.setup();
    type User = { id: number; name: string };
    const users: User[] = [{ id: 1, name: 'Ana' }, { id: 2, name: 'Luis' }, { id: 3, name: 'Ana' }];
    const onChange = vi.fn();
    const { container } = render(
      <form>
        <Autocomplete
          multiple
          freeText
          name="users"
          options={users}
          getOptionLabel={(u) => u.name}
          getOptionKey={(u) => String(u.id)}
          defaultValue={[users[0]]}
          onChange={(v) => {
            const typed: (User | string)[] = v;
            onChange(typed);
          }}
        />
      </form>
    );
    await user.click(field());
    expect(screen.getAllByRole('option').map((o) => o.getAttribute('aria-selected'))).toEqual(['true', 'false', 'false']);
    await user.click(screen.getAllByRole('option')[2]);
    expect(onChange).toHaveBeenLastCalledWith([users[0], users[2]]);
    expect(shown()).toHaveLength(3); // it stays open
    await user.type(field(), 'other{Enter}');
    expect(new FormData(container.querySelector('form')!).getAll('users')).toEqual(['1', '3', 'other']);
    await user.click(screen.getByRole('button', { name: 'Remove other' }));
    expect(document.activeElement).toBe(field());
    await user.keyboard('{Backspace}');
    expect(onChange).toHaveBeenLastCalledWith([users[0]]);
  });

  it('asks the app for the options, after a pause', () => {
    vi.useFakeTimers();
    try {
      const onSearch = vi.fn();
      const onChange = vi.fn();
      const props: AutocompleteProps<string> = { options: ['old'], onSearch, onChange };
      const { rerender } = render(<Autocomplete {...props} />);
      fireEvent.click(field());
      expect(onSearch).toHaveBeenLastCalledWith('');
      for (const value of ['p', 'pe', 'ped']) fireEvent.change(field(), { target: { value } });
      expect(onSearch).toHaveBeenCalledTimes(1);
      // the options of the previous text cannot be chosen by mistake
      expect(shown()).toEqual([]);
      expect(screen.getByRole('status').textContent).toBe('Loading...');
      fireEvent.keyDown(field(), { key: 'Enter' });
      expect(onChange).not.toHaveBeenCalled();
      act(() => void vi.advanceTimersByTime(300));
      expect(onSearch).toHaveBeenLastCalledWith('ped');
      expect(onSearch).toHaveBeenCalledTimes(2);
      rerender(<Autocomplete {...props} options={['orders', 'pedidos']} loading />);
      expect(shown()).toEqual([]);
      rerender(<Autocomplete {...props} options={['orders', 'pedidos']} />);
      expect(shown()).toEqual(['orders', 'pedidos']); // as they came
      fireEvent.keyDown(field(), { key: 'Enter' });
      expect(onChange).toHaveBeenLastCalledWith('orders');
      fireEvent.change(field(), { target: { value: 'x' } });
      fireEvent.blur(field());
      act(() => void vi.advanceTimersByTime(1000));
      expect(onSearch).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it('draws part of a long list', async () => {
    const user = userEvent.setup();
    render(<Autocomplete options={Array.from({ length: 5000 }, (_, i) => `row ${i}`)} maxOptions={50} />);
    await user.click(field());
    expect(shown()).toHaveLength(50);
    expect(screen.getByRole('status').textContent).toBe('4950 more: keep typing');
    await user.type(field(), 'row 4999');
    expect(shown()).toEqual(['row 4999']);
  });

  it('Escape closes the list before the dialog, and the IME keeps its Enter', () => {
    const onClose = vi.fn();
    const onChange = vi.fn();
    render(<Dialog open title="d" onClose={onClose}><Autocomplete options={fruits} onChange={onChange} /></Dialog>);
    fireEvent.change(field(), { target: { value: 'ch' } });
    fireEvent.keyDown(field(), { key: 'Enter', isComposing: true });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.keyDown(field(), { key: 'Escape' });
    expect(shown()).toEqual([]);
    fireEvent.keyDown(field(), { key: 'Escape' });
    expect(field().value).toBe('');
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.keyDown(field(), { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('does nothing when it is read-only or disabled', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Autocomplete options={fruits} multiple readOnly defaultValue={['Apple']} />);
    await user.click(field());
    await user.keyboard('{ArrowDown}{Backspace}');
    expect(shown()).toEqual([]);
    expect(screen.getByText('Apple')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Remove Apple' })).toBeNull();
    rerender(<Autocomplete options={fruits} multiple disabled defaultValue={['Apple']} />);
    expect(field().disabled).toBe(true);
  });
});
