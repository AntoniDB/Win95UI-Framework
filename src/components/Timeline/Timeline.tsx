import { forwardRef } from 'react';
import { cx } from '../../utils';
import { timelineClasses as c } from './Timeline.styles';
import type { TimelineProps, TimelineStatus } from './Timeline.types';

const LABELS: Record<TimelineStatus, string> = {
  info: 'Information',
  success: 'Success',
  warning: 'Warning',
  error: 'Error',
};

export const Timeline = forwardRef<HTMLOListElement, TimelineProps>(function Timeline(
  { items, align = 'left', labels, className, ...rest },
  ref
) {
  return (
    <ol ref={ref} className={cx(c.root, align === 'alternate' && c.alternate, className)} {...rest}>
      {items.map(({ id, title, time, content, icon, status }) => {
        const name = status && { role: 'img', 'aria-label': labels?.[status] ?? LABELS[status] };
        return (
          <li key={id} className={cx(c.item, status && `${c.item}--${status}`)}>
            {time != null && <div className={c.time}>{time}</div>}
            <div className={c.axis}>
              <span className={icon ? c.icon : c.mark} {...name}>{icon}</span>
            </div>
            <div className={c.body}>
              <div className={c.title}>{title}</div>
              {content}
            </div>
          </li>
        );
      })}
    </ol>
  );
});
