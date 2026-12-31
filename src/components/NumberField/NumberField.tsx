import { forwardRef, useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import { cx } from '../../utils';
import { useControlled } from '../../internal/useControlled';
import { useMergedRef } from '../../internal/useMergedRef';
import { textFieldClasses } from '../TextField/TextField.styles';
import { decimalsOf, parseNumber, round } from './number';
import { numberFieldClasses as c } from './NumberField.styles';
import type { NumberFieldProps } from './NumberField.types';

/** ms until an arrow held down starts to repeat, and between repetitions */
const REPEAT = { delay: 400, every: 60 };

export const NumberField = forwardRef<HTMLInputElement, NumberFieldProps>(function NumberField(
  {
    label,
    error,
    fullWidth = false,
    value: valueProp,
    defaultValue = null,
    onChange,
    min = -Infinity,
    max = Infinity,
    step = 1,
    precision,
    labels,
    className,
    style,
    id: idProp,
    disabled,
    readOnly,
    onKeyDown,
    onBlur,
    'aria-describedby': describedBy,
    ...rest
  },
  ref
) {
  const autoId = useId();
  const id = idProp ?? `w95-nf-${autoId}`;
  const errorId = error ? `${id}-error` : undefined;
  const inputRef = useRef<HTMLInputElement>(null);
  const setInput = useMergedRef(ref, inputRef);
  const [value, setValue] = useControlled(valueProp, defaultValue);
  /** what is being typed; null when the field shows its value */
  const [draft, setDraft] = useState<string | null>(null);
  const canEdit = !disabled && !readOnly;

  const format = (n: number | null) => (n === null ? '' : precision === undefined ? String(n) : n.toFixed(precision));

  /** false: it was already there */
  const save = (next: number | null): boolean => {
    const valid = next === null ? null : Math.max(min, Math.min(max, precision === undefined ? next : round(next, precision)));
    setDraft(null);
    if (valid === value) return false;
    setValue(valid);
    onChange?.(valid);
    return true;
  };

  /** number typed so far, or the value if it is not a number */
  const typed = () => {
    if (draft === null) return value;
    return draft.trim() === '' ? null : parseNumber(draft) ?? value;
  };

  const move = (steps: number): boolean => {
    if (!canEdit) return false;
    const from = typed() ?? 0;
    // without the binary noise of 0.1 + 0.2
    return save(round(from + steps * step, Math.max(decimalsOf(from), decimalsOf(step))));
  };

  const latestMove = useRef(move);
  useEffect(() => {
    latestMove.current = move;
  });
  const stopRepeating = useRef<() => void>();
  useEffect(() => () => stopRepeating.current?.(), []);

  const hold = (e: PointerEvent, direction: 1 | -1) => {
    if (e.button !== 0) return;
    e.preventDefault(); // the focus stays in the field
    if (e.pointerType !== 'touch') inputRef.current?.focus();
    stopRepeating.current?.();
    latestMove.current(direction);
    let timer = window.setTimeout(function repeat() {
      if (!latestMove.current(direction)) return stop(); // it reached the limit
      timer = window.setTimeout(repeat, REPEAT.every);
    }, REPEAT.delay);
    const stop = () => {
      window.clearTimeout(timer);
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
      window.removeEventListener('blur', stop);
    };
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
    window.addEventListener('blur', stop);
    stopRepeating.current = stop;
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented || e.nativeEvent.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
    const steps = { ArrowUp: 1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key];
    if (steps) {
      e.preventDefault();
      move(steps);
    } else if (e.key === 'Enter') {
      if (draft !== null) save(typed());
    } else if (e.key === 'Escape' && draft !== null) {
      e.preventDefault(); // discards; it must not close the dialog too
      setDraft(null);
    }
  };

  const arrow = (direction: 1 | -1) => (
    <button
      type="button"
      tabIndex={-1}
      aria-label={direction === 1 ? labels?.increase ?? 'Increase' : labels?.decrease ?? 'Decrease'}
      aria-controls={id}
      disabled={!canEdit}
      aria-disabled={(value !== null && draft === null && (direction === 1 ? value >= max : value <= min)) || undefined}
      className={cx(c.arrow, direction === 1 ? c.up : c.down)}
      onPointerDown={(e) => hold(e, direction)}
      onMouseDown={(e) => e.preventDefault()}
      onClick={(e) => {
        if (e.detail === 0) move(direction); // pressed by a screen reader
      }}
    />
  );

  return (
    <div className={cx(textFieldClasses.root, fullWidth && textFieldClasses.fullWidth, className)} style={style}>
      {label && <label htmlFor={id} className={textFieldClasses.label}>{label}</label>}
      <span className={c.wrap}>
        <input
          ref={setInput}
          id={id}
          type="text"
          role="spinbutton"
          autoComplete="off"
          // the numeric keyboards of phones have no minus sign
          inputMode={min < 0 ? 'text' : precision === 0 ? 'numeric' : 'decimal'}
          {...rest}
          disabled={disabled}
          readOnly={readOnly}
          className={cx(textFieldClasses.input, c.input)}
          value={draft ?? format(value)}
          aria-valuenow={value ?? undefined}
          aria-valuemin={Number.isFinite(min) ? min : undefined}
          aria-valuemax={Number.isFinite(max) ? max : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={[describedBy, errorId].filter(Boolean).join(' ') || undefined}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={(e) => {
            if (draft !== null) save(typed());
            onBlur?.(e);
          }}
        />
        <span className={c.arrows}>
          {arrow(1)}
          {arrow(-1)}
        </span>
      </span>
      {error && <span id={errorId} className={textFieldClasses.error} role="alert">{error}</span>}
    </div>
  );
});
