"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LogConsole = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const Button_1 = require("../Button");
const utils_1 = require("../../utils");
const LogConsole_styles_1 = require("./LogConsole.styles");
const GLYPHS = { info: 'i', success: '\u2713', warning: '!', error: '\u00D7' };
function formatTime(time) {
    if (typeof time === 'string')
        return time;
    const d = new Date(time);
    return [d.getHours(), d.getMinutes(), d.getSeconds()].map((n) => String(n).padStart(2, '0')).join(':');
}
const LogRow = (0, react_1.memo)(function LogRow({ entry, expanded, onToggle, onAction, }) {
    const hasDetail = entry.detail !== undefined && entry.detail !== null && entry.detail !== '';
    return ((0, jsx_runtime_1.jsxs)("div", { className: (0, utils_1.cx)(LogConsole_styles_1.logConsoleClasses.entry, `${LogConsole_styles_1.logConsoleClasses.entry}--${entry.level}`), children: [hasDetail ? ((0, jsx_runtime_1.jsx)("button", { type: "button", className: LogConsole_styles_1.logConsoleClasses.toggle, "aria-expanded": expanded, "aria-label": expanded ? 'Hide details' : 'Show details', onClick: () => onToggle(entry.id), children: expanded ? '-' : '+' })) : ((0, jsx_runtime_1.jsx)("span", { className: LogConsole_styles_1.logConsoleClasses.spacer })), (0, jsx_runtime_1.jsx)("span", { className: LogConsole_styles_1.logConsoleClasses.time, children: formatTime(entry.time) }), (0, jsx_runtime_1.jsx)("span", { className: LogConsole_styles_1.logConsoleClasses.icon, role: "img", "aria-label": entry.level, children: GLYPHS[entry.level] }), (0, jsx_runtime_1.jsxs)("div", { className: LogConsole_styles_1.logConsoleClasses.body, children: [(0, jsx_runtime_1.jsx)("div", { className: LogConsole_styles_1.logConsoleClasses.message, children: entry.message }), hasDetail && expanded && (0, jsx_runtime_1.jsx)("div", { className: LogConsole_styles_1.logConsoleClasses.detail, children: entry.detail })] }), !!entry.actions?.length && ((0, jsx_runtime_1.jsx)("span", { className: LogConsole_styles_1.logConsoleClasses.actions, children: entry.actions.map((a) => ((0, jsx_runtime_1.jsx)(Button_1.Button, { className: LogConsole_styles_1.logConsoleClasses.action, disabled: a.disabled, onClick: () => onAction(entry.id, a.id), children: a.label }, a.id))) }))] }));
});
exports.LogConsole = (0, react_1.forwardRef)(function LogConsole({ entries, onAction, autoScroll = true, onClear, clearLabel = 'Clear', filter, className, ...rest }, ref) {
    const [expanded, setExpanded] = (0, react_1.useState)(() => new Set());
    const listRef = (0, react_1.useRef)(null);
    const atBottom = (0, react_1.useRef)(true);
    const latestAction = (0, react_1.useRef)(onAction);
    (0, react_1.useEffect)(() => {
        latestAction.current = onAction;
    });
    const visible = (0, react_1.useMemo)(() => {
        if (!filter)
            return entries;
        return entries.filter(typeof filter === 'function' ? filter : (e) => filter.includes(e.level));
    }, [entries, filter]);
    // stable callbacks, so appending an entry does not re-render the others
    const toggle = (0, react_1.useCallback)((id) => {
        setExpanded((cur) => {
            const next = new Set(cur);
            if (!next.delete(id))
                next.add(id);
            return next;
        });
    }, []);
    const act = (0, react_1.useCallback)((entryId, actionId) => latestAction.current?.(entryId, actionId), []);
    // turning autoScroll on goes to the end, even if the user had scrolled up
    (0, react_1.useEffect)(() => {
        if (autoScroll)
            atBottom.current = true;
    }, [autoScroll]);
    (0, react_1.useEffect)(() => {
        const list = listRef.current;
        if (list && autoScroll && atBottom.current)
            list.scrollTop = list.scrollHeight;
    }, [visible, autoScroll]);
    return ((0, jsx_runtime_1.jsxs)("div", { ref: ref, className: (0, utils_1.cx)(LogConsole_styles_1.logConsoleClasses.root, className), ...rest, children: [onClear && ((0, jsx_runtime_1.jsx)("div", { className: LogConsole_styles_1.logConsoleClasses.bar, children: (0, jsx_runtime_1.jsx)(Button_1.Button, { className: LogConsole_styles_1.logConsoleClasses.clear, disabled: entries.length === 0, onClick: onClear, children: clearLabel }) })), (0, jsx_runtime_1.jsx)("div", { ref: listRef, role: "log", tabIndex: 0, className: LogConsole_styles_1.logConsoleClasses.list, onScroll: (e) => {
                    const el = e.currentTarget;
                    atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 4;
                }, children: visible.map((entry) => ((0, jsx_runtime_1.jsx)(LogRow, { entry: entry, expanded: expanded.has(entry.id), onToggle: toggle, onAction: act }, entry.id))) })] }));
});
