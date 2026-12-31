import { forwardRef } from 'react';
import { cx } from '../../utils';
import { skeletonClasses as c } from './Skeleton.styles';
import type { SkeletonProps } from './Skeleton.types';

export const Skeleton = forwardRef<HTMLDivElement, SkeletonProps>(function Skeleton(
  { variant = 'text', lines = 1, width, height, animated = true, className, style, ...rest },
  ref
) {
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={cx(c.root, animated && c.animated, className)}
      style={{ width, ...style }}
      {...rest}
    >
      {variant === 'rect' ? (
        <div className={c.rect} style={{ height }} />
      ) : (
        Array.from({ length: lines }, (_, i) => (
          <div key={i} className={c.line} style={{ height, width: lines > 1 && i === lines - 1 ? '60%' : undefined }} />
        ))
      )}
    </div>
  );
});
