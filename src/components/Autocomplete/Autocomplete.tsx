import { forwardRef, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { ForwardedRef, KeyboardEvent, ReactElement } from 'react';
import { cx } from '../../utils';
import { createMatcher } from '../../internal/matches';
import { useAnchor } from '../../internal/useAnchor';
import { useControlled } from '../../internal/useControlled';
import { useIsoLayoutEffect } from '../../internal/useIsoLayoutEffect';
import { useMergedRef } from '../../internal/useMergedRef';
import { usePortal } from '../../internal/usePortal';
import { Badge } from '../Badge';
import { textFieldClasses } from '../TextField/TextField.styles';
import { autocompleteClasses as c } from './Autocomplete.styles';
import type { AutocompleteLabels, AutocompleteProps, AutocompleteValue } from './Autocomplete.types';

const LABELS: AutocompleteLabels = {
  noOptions: 'No matches',
  loading: 'Loading...',
  more: (hidden) => `${hidden} more: keep typing`,
  toggle: 'Show options',
  remove: (label) => `Remove ${label}`,
};

const LIST_HEIGHT = 200;
const PAGE = 8;

function AutocompleteInner<
  T,
  Multiple extends boolean | undefined = false,
  FreeText extends boolean | undefined = false,
>(
  {
    options,
    getOptionLabel = String,
    getOptionKey = getOptionLabel,
    isOptionDisabled = () => false,
    value: valueProp,
    defaultValue,
    onChange,
    multiple,
    freeText,
    onSearch,
    searchDelay = 300,
    loading = false,
    filter,
    maxOptions = 200,
    label,
    error,
    fullWidth = false,
    labels,
    name,
    className,
    style,
    id: idProp,
    disabled = false,
    readOnly = false,
    placeholder,
    onKeyDown,
    onBlur,
    onMouseDown,
    onClick,
    'aria-describedby': describedBy,
    ...rest
  }: AutocompleteProps<T, Multiple, FreeText>,
  ref: ForwardedRef<HTMLInputElement>
) {
  const autoId = useId();
  const id = idProp ?? `w95-ac-${autoId}`;
  const errorId = error ? `${id}-error` : undefined;
  const text = { ...LABELS, ...labels };
  const canEdit = !disabled && !readOnly;

  const inputRef = useRef<HTMLInputElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const setInput = useMergedRef(ref, inputRef);

  /* ---------- value ---------- */

  type Value = AutocompleteValue<T, Multiple, FreeText>;
  type Item = T | string;
  const [value, setValue] = useControlled<Value>(valueProp, defaultValue ?? ((multiple ? [] : null) as Value));
  // one shape for both cases
  const items = (multiple ? value : value === null ? [] : [value]) as Item[];

  const isFree = (item: Item): item is string =>
    !!freeText && typeof item === 'string' && !(options as unknown[]).includes(item);
  const labelOf = (item: Item) => (isFree(item) ? item : getOptionLabel(item as T));
  const keyOf = (item: Item) => (isFree(item) ? item : getOptionKey(item as T));
  const chosenKeys = new Set(items.map(keyOf));

  const change = (next: Item[]) => {
    const result = (multiple ? next : next[0] ?? null) as Value;
    setValue(result);
    onChange?.(result);
  };

  /* ---------- text and options ---------- */

  /** what is being typed; null when the field shows its value */
  const [draft, setDraft] = useState<string | null>(null);
  const [isOpen, setOpen] = useState(false);
  /** typed, but not searched for yet: the options are still those of the previous text */
  const [isWaiting, setWaiting] = useState(false);
  const [active, setActive] = useState(-1);
  const shownText = draft ?? (multiple || !items.length ? '' : labelOf(items[0]));
  // opening the list of a field with a value shows all the options, not only that one
  const query = draft ?? '';

  const matching = useMemo(() => {
    if (!isOpen || filter === false || (!filter && onSearch) || !query.trim()) return options;
    const matches = createMatcher(query);
    return options.filter((option) => (filter ? filter(option, query) : matches(getOptionLabel(option))));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- these functions are usually new on every render
  }, [options, query, isOpen, filter === false, !!onSearch]);
  const isLoading = loading || isWaiting;
  const shown = isLoading ? [] : matching.slice(0, maxOptions);

  const timer = useRef<ReturnType<typeof setTimeout>>();
  const latestSearch = useRef(onSearch);
  useEffect(() => {
    latestSearch.current = onSearch;
  });
  useEffect(() => () => clearTimeout(timer.current), []);

  const searchFor = (wanted: string, delay: number) => {
    clearTimeout(timer.current);
    if (!onSearch) return;
    const run = () => {
      setWaiting(false);
      latestSearch.current?.(wanted);
    };
    if (!delay) return run();
    setWaiting(true);
    timer.current = setTimeout(run, delay);
  };

  const open = () => {
    if (!canEdit || isOpen) return;
    setOpen(true);
    setActive(multiple || draft !== null ? -1 : options.findIndex((option) => chosenKeys.has(getOptionKey(option))));
    searchFor(query, 0);
  };
  const close = () => {
    clearTimeout(timer.current);
    setWaiting(false);
    setOpen(false);
    setActive(-1);
  };

  const firstEnabled = shown.findIndex((option) => !isOptionDisabled(option));
  // Enter takes the first match, except where the text itself is already a valid answer
  const highlighted = active >= 0 && active < shown.length ? active : query.trim() && !freeText ? firstEnabled : -1;

  /* ---------- choosing ---------- */

  const choose = (option: T) => {
    if (isOptionDisabled(option)) return;
    setDraft(null);
    if (!multiple) {
      close();
      if (!chosenKeys.has(getOptionKey(option))) change([option]);
      return;
    }
    const key = getOptionKey(option);
    change(chosenKeys.has(key) ? items.filter((item) => keyOf(item) !== key) : [...items, option]);
    if (draft) searchFor('', 0);
  };

  const remove = (index: number) => {
    change(items.filter((_, i) => i !== index));
    inputRef.current?.focus(); // the button that was pressed is gone
  };

  /** Takes the typed text as the answer, if it can be one. */
  const saveText = () => {
    if (draft === null) return;
    setDraft(null);
    const typed = draft.trim();
    if (!typed) {
      if (!multiple && items.length) change([]);
      return;
    }
    const same = (option: T) => getOptionLabel(option).toLowerCase() === typed.toLowerCase();
    const option = isLoading ? undefined : options.find((o) => same(o) && !isOptionDisabled(o));
    const answer: Item | undefined = option ?? (freeText ? typed : undefined);
    if (answer === undefined || chosenKeys.has(keyOf(answer))) return;
    change(multiple ? [...items, answer] : [answer]);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented || e.nativeEvent.isComposing || !canEdit) return;
    const goTo = (from: number, by: 1 | -1) => {
      let next = Math.max(0, Math.min(shown.length - 1, from));
      while (shown[next] && isOptionDisabled(shown[next])) next += by;
      if (shown[next]) setActive(next);
    };
    switch (e.key) {
      case 'ArrowDown':
        if (isOpen) goTo(highlighted + 1, 1);
        else open();
        break;
      case 'ArrowUp':
        if (isOpen) goTo(highlighted < 0 ? shown.length - 1 : highlighted - 1, -1);
        else open();
        break;
      case 'PageDown':
      case 'PageUp':
        if (!isOpen) return;
        goTo(highlighted + (e.key === 'PageDown' ? PAGE : -PAGE), e.key === 'PageDown' ? -1 : 1);
        break;
      case 'Enter':
        // with nothing to choose or save, it is for the form
        if (isOpen && shown[highlighted]) choose(shown[highlighted]);
        else if (draft !== null && freeText) {
          saveText();
          close();
        } else if (!isOpen) return;
        else if (!isLoading) close(); // the answer to what was typed is on its way
        break;
      case 'Escape':
        // it must not close the dialog too
        if (!isOpen && draft === null) return;
        if (!isOpen) setDraft(null);
        close();
        break;
      case 'Backspace':
        if (!multiple || shownText || !items.length) return;
        remove(items.length - 1);
        break;
      default:
        return;
    }
    e.preventDefault();
  };

  /* ---------- list ---------- */

  const portal = usePortal();
  const place = useAnchor(isOpen && !!portal, fieldRef, LIST_HEIGHT);

  useIsoLayoutEffect(() => {
    const list = listRef.current;
    const option = highlighted < 0 ? null : (list?.children[highlighted] as HTMLElement | undefined);
    if (!list || !option) return;
    if (option.offsetTop < list.scrollTop) list.scrollTop = option.offsetTop;
    else if (option.offsetTop + option.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTop = option.offsetTop + option.offsetHeight - list.clientHeight;
    }
  }, [highlighted, place]);

  // with free text, finding nothing is not a problem to tell about
  const isListShown = isOpen && (isLoading || shown.length > 0 || !freeText);
  const popup = isListShown && portal && (
    // pressing the list, or its scrollbar, must not take the focus out of the field
    <div className={c.popup} style={place} onMouseDown={(e) => e.preventDefault()}>
      <ul
        ref={listRef}
        id={`${id}-list`}
        role="listbox"
        aria-label={label ?? rest['aria-label']}
        aria-multiselectable={multiple || undefined}
        className={c.list}
        hidden={!shown.length}
      >
        {shown.map((option, i) => {
          const isChosen = chosenKeys.has(getOptionKey(option));
          return (
            <li
              key={getOptionKey(option)}
              id={`${id}-${i}`}
              role="option"
              aria-selected={isChosen}
              aria-disabled={isOptionDisabled(option) || undefined}
              className={cx(
                c.option,
                i === highlighted && c.optionActive,
                isOptionDisabled(option) && c.optionDisabled
              )}
              // not onPointerEnter: it also comes when the list scrolls under a still pointer
              onPointerMove={() => i !== highlighted && !isOptionDisabled(option) && setActive(i)}
              onClick={() => choose(option)}
            >
              {multiple && <span className={c.check} aria-hidden="true">{isChosen ? '\u2713' : ''}</span>}
              {getOptionLabel(option)}
            </li>
          );
        })}
      </ul>
      {(isLoading || !shown.length || matching.length > shown.length) && (
        <div className={c.message} role="status">
          {isLoading ? text.loading : shown.length ? text.more(matching.length - shown.length) : text.noOptions}
        </div>
      )}
    </div>
  );

  const wasFocused = useRef(false);

  return (
    <div className={cx(textFieldClasses.root, fullWidth && textFieldClasses.fullWidth, className)} style={style}>
      {label && <label htmlFor={id} className={textFieldClasses.label}>{label}</label>}
      <div
        ref={fieldRef}
        className={cx(c.field, disabled && c.disabled)}
        onMouseDown={(e) => {
          if (e.target === inputRef.current) return;
          e.preventDefault();
          if (!disabled) inputRef.current?.focus();
        }}
      >
        {multiple &&
          items.map((item, i) => (
            <Badge
              key={keyOf(item)}
              className={c.tag}
              deleteLabel={text.remove(labelOf(item))}
              onDelete={canEdit ? () => remove(i) : undefined}
            >
              {labelOf(item)}
            </Badge>
          ))}
        <input
          ref={setInput}
          id={id}
          type="text"
          role="combobox"
          autoComplete="off"
          spellCheck={false}
          {...rest}
          placeholder={multiple && items.length ? undefined : placeholder}
          disabled={disabled}
          readOnly={readOnly}
          className={c.input}
          value={shownText}
          aria-expanded={isListShown}
          aria-controls={isListShown ? `${id}-list` : undefined}
          aria-autocomplete="list"
          aria-activedescendant={isListShown && highlighted >= 0 ? `${id}-${highlighted}` : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={[describedBy, errorId].filter(Boolean).join(' ') || undefined}
          onChange={(e) => {
            setDraft(e.target.value);
            setOpen(true);
            setActive(-1);
            searchFor(e.target.value, searchDelay);
          }}
          onKeyDown={handleKeyDown}
          onMouseDown={(e) => {
            wasFocused.current = document.activeElement === e.currentTarget;
            onMouseDown?.(e);
          }}
          onClick={(e) => {
            // so that typing replaces the value, as when coming with Tab
            if (!wasFocused.current) e.currentTarget.select();
            open();
            onClick?.(e);
          }}
          onBlur={(e) => {
            saveText();
            close();
            onBlur?.(e);
          }}
        />
        <button
          type="button"
          tabIndex={-1}
          className={c.arrow}
          aria-label={text.toggle}
          disabled={!canEdit}
          onClick={() => (isOpen ? close() : open())}
        />
      </div>
      {name && items.map((item) => <input key={keyOf(item)} type="hidden" name={name} value={keyOf(item)} disabled={disabled} />)}
      {error && <span id={errorId} className={textFieldClasses.error} role="alert">{error}</span>}
      {popup && portal?.(popup)}
    </div>
  );
}

export const Autocomplete = forwardRef(AutocompleteInner) as <
  T,
  Multiple extends boolean | undefined = false,
  FreeText extends boolean | undefined = false,
>(
  props: AutocompleteProps<T, Multiple, FreeText> & { ref?: ForwardedRef<HTMLInputElement> }
) => ReactElement;
