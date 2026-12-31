import { forwardRef } from 'react';
import type { ReactNode } from 'react';
import { cx } from '../../utils';
import { badgeClasses as c } from './Badge.styles';
import type { BadgeProps } from './Badge.types';

function counterText(content: ReactNode, max: number, showZero: boolean): ReactNode {
  if (content === 0 && !showZero) return null;
  if (typeof content === 'number' && content > max) return `${max}+`;
  return typeof content === 'boolean' || content === '' ? null : content ?? null;
}

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(function Badge(props, ref) {
  const {
    variant = 'raised',
    onDelete,
    deleteLabel = 'Remove',
    badgeContent,
    max = 99,
    showZero = false,
    dot = false,
    className,
    children,
    ...rest
  } = props;

  // by the presence of the prop, so the children do not become a label when the counter empties
  if ('badgeContent' in props || 'dot' in props) {
    const text = counterText(badgeContent, max, showZero);
    return (
      <span ref={ref} className={cx(c.anchor, className)} {...rest}>
        {children}
        {dot ? <span className={c.dot} aria-hidden="true" /> : text !== null && <span className={c.count}>{text}</span>}
      </span>
    );
  }

  return (
    <span ref={ref} className={cx(c.root, variant === 'sunken' && c.sunken, className)} {...rest}>
      {children}
      {onDelete && (
        <button type="button" className={c.delete} aria-label={deleteLabel} onClick={onDelete}>
          x
        </button>
      )}
    </span>
  );
});
