import { forwardRef, memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '../Button';
import { cx } from '../../utils';
import { logConsoleClasses as c } from './LogConsole.styles';
import type { LogConsoleProps, LogEntry, LogLevel } from './LogConsole.types';

const GLYPHS: Record<LogLevel, string> = { info: 'i', success: '\u2713', warning: '!', error: '\u00D7' };

function formatTime(time: LogEntry['time']): string {
  if (typeof time === 'string') return time;
  const d = new Date(time);
  return [d.getHours(), d.getMinutes(), d.getSeconds()].map((n) => String(n).padStart(2, '0')).join(':');
}

const LogRow = memo(function LogRow({
  entry,
  expanded,
  onToggle,
  onAction,
}: {
  entry: LogEntry;
  expanded: boolean;
  onToggle: (id: string) => void;
  onAction: (entryId: string, actionId: string) => void;
}) {
  const hasDetail = entry.detail !== undefined && entry.detail !== null && entry.detail !== '';
  return (
    <div className={cx(c.entry, `${c.entry}--${entry.level}`)}>
      {hasDetail ? (
        <button
          type="button"
          className={c.toggle}
          aria-expanded={expanded}
          aria-label={expanded ? 'Hide details' : 'Show details'}
          onClick={() => onToggle(entry.id)}
        >
          {expanded ? '-' : '+'}
        </button>
      ) : (
        <span className={c.spacer} />
      )}
      <span className={c.time}>{formatTime(entry.time)}</span>
      <span className={c.icon} role="img" aria-label={entry.level}>{GLYPHS[entry.level]}</span>
      <div className={c.body}>
        <div className={c.message}>{entry.message}</div>
        {hasDetail && expanded && <div className={c.detail}>{entry.detail}</div>}
      </div>
      {!!entry.actions?.length && (
        <span className={c.actions}>
          {entry.actions.map((a) => (
            <Button key={a.id} className={c.action} disabled={a.disabled} onClick={() => onAction(entry.id, a.id)}>
              {a.label}
            </Button>
          ))}
        </span>
      )}
    </div>
  );
});

export const LogConsole = forwardRef<HTMLDivElement, LogConsoleProps>(function LogConsole(
  { entries, onAction, autoScroll = true, onClear, clearLabel = 'Clear', filter, className, ...rest },
  ref
) {
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set());
  const listRef = useRef<HTMLDivElement>(null);
  const atBottom = useRef(true);
  const latestAction = useRef(onAction);
  useEffect(() => {
    latestAction.current = onAction;
  });

  const visible = useMemo(() => {
    if (!filter) return entries;
    return entries.filter(typeof filter === 'function' ? filter : (e) => filter.includes(e.level));
  }, [entries, filter]);

  // stable callbacks, so appending an entry does not re-render the others
  const toggle = useCallback((id: string) => {
    setExpanded((cur) => {
      const next = new Set(cur);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }, []);
  const act = useCallback((entryId: string, actionId: string) => latestAction.current?.(entryId, actionId), []);

  // turning autoScroll on goes to the end, even if the user had scrolled up
  useEffect(() => {
    if (autoScroll) atBottom.current = true;
  }, [autoScroll]);

  useEffect(() => {
    const list = listRef.current;
    if (list && autoScroll && atBottom.current) list.scrollTop = list.scrollHeight;
  }, [visible, autoScroll]);

  return (
    <div ref={ref} className={cx(c.root, className)} {...rest}>
      {onClear && (
        <div className={c.bar}>
          <Button className={c.clear} disabled={entries.length === 0} onClick={onClear}>{clearLabel}</Button>
        </div>
      )}
      <div
        ref={listRef}
        role="log"
        tabIndex={0}
        className={c.list}
        onScroll={(e) => {
          const el = e.currentTarget;
          atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 4;
        }}
      >
        {visible.map((entry) => (
          <LogRow key={entry.id} entry={entry} expanded={expanded.has(entry.id)} onToggle={toggle} onAction={act} />
        ))}
      </div>
    </div>
  );
});
