import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { forwardRef, memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '../Button/index.js';
import { cx } from '../../utils.js';
import { logConsoleClasses as c } from './LogConsole.styles.js';
const GLYPHS = { info: 'i', success: '\u2713', warning: '!', error: '\u00D7' };
function formatTime(time) {
    if (typeof time === 'string')
        return time;
    const d = new Date(time);
    return [d.getHours(), d.getMinutes(), d.getSeconds()].map((n) => String(n).padStart(2, '0')).join(':');
}
const LogRow = memo(function LogRow({ entry, expanded, onToggle, onAction, }) {
    const hasDetail = entry.detail !== undefined && entry.detail !== null && entry.detail !== '';
    return (_jsxs("div", { className: cx(c.entry, `${c.entry}--${entry.level}`), children: [hasDetail ? (_jsx("button", { type: "button", className: c.toggle, "aria-expanded": expanded, "aria-label": expanded ? 'Hide details' : 'Show details', onClick: () => onToggle(entry.id), children: expanded ? '-' : '+' })) : (_jsx("span", { className: c.spacer })), _jsx("span", { className: c.time, children: formatTime(entry.time) }), _jsx("span", { className: c.icon, role: "img", "aria-label": entry.level, children: GLYPHS[entry.level] }), _jsxs("div", { className: c.body, children: [_jsx("div", { className: c.message, children: entry.message }), hasDetail && expanded && _jsx("div", { className: c.detail, children: entry.detail })] }), !!entry.actions?.length && (_jsx("span", { className: c.actions, children: entry.actions.map((a) => (_jsx(Button, { className: c.action, disabled: a.disabled, onClick: () => onAction(entry.id, a.id), children: a.label }, a.id))) }))] }));
});
export const LogConsole = forwardRef(function LogConsole({ entries, onAction, autoScroll = true, onClear, clearLabel = 'Clear', filter, className, ...rest }, ref) {
    const [expanded, setExpanded] = useState(() => new Set());
    const listRef = useRef(null);
    const atBottom = useRef(true);
    const latestAction = useRef(onAction);
    useEffect(() => {
        latestAction.current = onAction;
    });
    const visible = useMemo(() => {
        if (!filter)
            return entries;
        return entries.filter(typeof filter === 'function' ? filter : (e) => filter.includes(e.level));
    }, [entries, filter]);
    // stable callbacks, so appending an entry does not re-render the others
    const toggle = useCallback((id) => {
        setExpanded((cur) => {
            const next = new Set(cur);
            if (!next.delete(id))
                next.add(id);
            return next;
        });
    }, []);
    const act = useCallback((entryId, actionId) => latestAction.current?.(entryId, actionId), []);
    // turning autoScroll on goes to the end, even if the user had scrolled up
    useEffect(() => {
        if (autoScroll)
            atBottom.current = true;
    }, [autoScroll]);
    useEffect(() => {
        const list = listRef.current;
        if (list && autoScroll && atBottom.current)
            list.scrollTop = list.scrollHeight;
    }, [visible, autoScroll]);
    return (_jsxs("div", { ref: ref, className: cx(c.root, className), ...rest, children: [onClear && (_jsx("div", { className: c.bar, children: _jsx(Button, { className: c.clear, disabled: entries.length === 0, onClick: onClear, children: clearLabel }) })), _jsx("div", { ref: listRef, role: "log", tabIndex: 0, className: c.list, onScroll: (e) => {
                    const el = e.currentTarget;
                    atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 4;
                }, children: visible.map((entry) => (_jsx(LogRow, { entry: entry, expanded: expanded.has(entry.id), onToggle: toggle, onAction: act }, entry.id))) })] }));
});
