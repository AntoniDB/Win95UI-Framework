import { forwardRef } from 'react';
import type { KeyboardEvent } from 'react';
import { Tooltip } from '../Tooltip';
import { cx } from '../../utils';
import { toolbarClasses as c } from './Toolbar.styles';
import type { ToolbarProps, ToolButtonProps, ToolbarSeparatorProps } from './Toolbar.types';

export const Toolbar = forwardRef<HTMLDivElement, ToolbarProps>(function Toolbar(
  { className, onKeyDown, children, ...rest },
  ref
) {
  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented) return;
    // only from a ToolButton: a text field or select in the toolbar keeps its own arrow keys
    const buttons = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>(`.${c.button}:not(:disabled)`));
    const idx = buttons.indexOf(e.target as HTMLButtonElement);
    if (idx < 0) return;
    let next: number;
    if (e.key === 'ArrowRight') next = (idx + 1) % buttons.length;
    else if (e.key === 'ArrowLeft') next = (idx - 1 + buttons.length) % buttons.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = buttons.length - 1;
    else return;
    e.preventDefault();
    buttons[next].focus();
  };
  return (
    <div ref={ref} role="toolbar" className={cx(c.root, className)} onKeyDown={handleKeyDown} {...rest}>
      {children}
    </div>
  );
});

export const ToolButton = forwardRef<HTMLButtonElement, ToolButtonProps>(function ToolButton(
  { icon, label, pressed, tooltip, className, ...rest },
  ref
) {
  const hasLabel = label !== undefined && label !== null && label !== '';
  const button = (
    <button
      ref={ref}
      type="button"
      aria-pressed={pressed}
      aria-label={!hasLabel && typeof tooltip === 'string' ? tooltip : undefined}
      className={cx(c.button, 'w95-focusable', pressed && c.buttonPressed, className)}
      {...rest}
    >
      {icon && <span className={c.icon} aria-hidden="true">{icon}</span>}
      {hasLabel && <span>{label}</span>}
    </button>
  );
  return tooltip ? <Tooltip content={tooltip}>{button}</Tooltip> : button;
});

export const ToolbarSeparator = forwardRef<HTMLDivElement, ToolbarSeparatorProps>(function ToolbarSeparator(
  { className, ...rest },
  ref
) {
  return <div ref={ref} role="separator" aria-orientation="vertical" className={cx(c.separator, className)} {...rest} />;
});
