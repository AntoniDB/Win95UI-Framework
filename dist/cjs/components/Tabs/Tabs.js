"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Tabs = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const utils_1 = require("../../utils");
const Tabs_styles_1 = require("./Tabs.styles");
/** Enabled tab closest to `index`: the one that took its place, then the ones before it. */
function neighbour(tabs, index) {
    return [...tabs.slice(index), ...tabs.slice(0, index).reverse()].find((t) => !t.disabled) ?? tabs[0];
}
exports.Tabs = (0, react_1.forwardRef)(function Tabs({ tabs, value, defaultValue, onChange, onClose, onAdd, fill = false, keepMounted = false, className, ...rest }, ref) {
    const [internal, setInternal] = (0, react_1.useState)(defaultValue ?? tabs[0]?.id ?? '');
    const lastIndex = (0, react_1.useRef)(0);
    // uncontrolled and the selected tab is gone (closed): move to the one next to it
    const selected = value ?? (tabs.some((t) => t.id === internal) ? internal : neighbour(tabs, lastIndex.current)?.id ?? '');
    const baseId = (0, react_1.useId)();
    const listRef = (0, react_1.useRef)(null);
    const closing = (0, react_1.useRef)(null);
    const [overflow, setOverflow] = (0, react_1.useState)(false);
    const tabElement = (id) => Array.from(listRef.current?.querySelectorAll('[role="tab"]') ?? []).find((el) => el.id === `${baseId}-tab-${id}`);
    const select = (id) => {
        if (value === undefined)
            setInternal(id);
        onChange?.(id);
    };
    const close = (id) => {
        closing.current = id;
        onClose?.(id);
    };
    (0, react_1.useEffect)(() => {
        const index = tabs.findIndex((t) => t.id === selected);
        if (index >= 0)
            lastIndex.current = index;
        if (value === undefined && selected !== internal)
            setInternal(selected);
    }, [tabs, selected, value, internal]);
    // the closed tab may take the focus with it: hand it to the selected one
    (0, react_1.useEffect)(() => {
        if (closing.current === null || tabs.some((t) => t.id === closing.current))
            return;
        closing.current = null;
        if (!document.activeElement || document.activeElement === document.body)
            tabElement(selected)?.focus();
    });
    // watching the tabs too catches label changes
    const ids = tabs.map((t) => t.id).join('\n');
    (0, react_1.useEffect)(() => {
        const list = listRef.current;
        if (!list)
            return;
        const measure = () => setOverflow(list.scrollWidth > list.clientWidth + 1);
        measure();
        if (typeof ResizeObserver === 'undefined')
            return;
        const observer = new ResizeObserver(measure);
        observer.observe(list);
        Array.from(list.children).forEach((el) => observer.observe(el));
        return () => observer.disconnect();
    }, [ids]);
    (0, react_1.useEffect)(() => {
        const list = listRef.current;
        const item = tabElement(selected)?.parentElement;
        if (!list || !item)
            return;
        // not scrollIntoView: it would scroll the page as well
        const left = item.offsetLeft;
        const right = left + item.offsetWidth;
        if (left < list.scrollLeft)
            list.scrollLeft = left;
        else if (right > list.scrollLeft + list.clientWidth)
            list.scrollLeft = right - list.clientWidth;
    }, [selected, ids, overflow]);
    const scroll = (direction) => {
        const list = listRef.current;
        if (list)
            list.scrollLeft += direction * Math.max(60, list.clientWidth / 2);
    };
    const onKeyDown = (e) => {
        if (e.key === 'Delete') {
            const current = tabs.find((t) => t.id === selected);
            if (!current?.closable || current.disabled)
                return;
            e.preventDefault();
            close(current.id);
            return;
        }
        const enabled = tabs.filter((t) => !t.disabled);
        const idx = enabled.findIndex((t) => t.id === selected);
        let next = -1;
        if (e.key === 'ArrowRight')
            next = (idx + 1) % enabled.length;
        else if (e.key === 'ArrowLeft')
            next = (idx - 1 + enabled.length) % enabled.length;
        else if (e.key === 'Home')
            next = 0;
        else if (e.key === 'End')
            next = enabled.length - 1;
        if (next >= 0 && enabled[next]) {
            e.preventDefault();
            select(enabled[next].id);
            tabElement(enabled[next].id)?.focus();
        }
    };
    const isMounted = (id) => keepMounted || id === selected;
    return ((0, jsx_runtime_1.jsxs)("div", { ref: ref, className: (0, utils_1.cx)(Tabs_styles_1.tabsClasses.root, fill && Tabs_styles_1.tabsClasses.fill, className), ...rest, children: [(0, jsx_runtime_1.jsxs)("div", { className: Tabs_styles_1.tabsClasses.bar, children: [(0, jsx_runtime_1.jsx)("div", { ref: listRef, role: "tablist", className: Tabs_styles_1.tabsClasses.list, onKeyDown: onKeyDown, children: tabs.map((t) => {
                            const isSel = t.id === selected;
                            return ((0, jsx_runtime_1.jsxs)("div", { role: "presentation", className: (0, utils_1.cx)(Tabs_styles_1.tabsClasses.item, isSel && Tabs_styles_1.tabsClasses.itemSelected), 
                                // middle click: keep the browser from starting its autoscroll
                                onMouseDown: t.closable ? (e) => { if (e.button === 1)
                                    e.preventDefault(); } : undefined, onAuxClick: t.closable ? (e) => { if (e.button === 1)
                                    close(t.id); } : undefined, children: [(0, jsx_runtime_1.jsxs)("button", { id: `${baseId}-tab-${t.id}`, type: "button", role: "tab", "aria-selected": isSel, "aria-controls": isMounted(t.id) ? `${baseId}-panel-${t.id}` : undefined, tabIndex: isSel ? 0 : -1, disabled: t.disabled, className: (0, utils_1.cx)(Tabs_styles_1.tabsClasses.tab, 'w95-focusable', isSel && Tabs_styles_1.tabsClasses.tabSelected, t.closable && Tabs_styles_1.tabsClasses.tabClosable), onClick: () => select(t.id), children: [t.label, t.dirty && (0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [" ", (0, jsx_runtime_1.jsx)("span", { className: Tabs_styles_1.tabsClasses.dirty, role: "img", "aria-label": "Unsaved changes", children: '\u25CF' })] })] }), t.closable && ((0, jsx_runtime_1.jsx)("button", { type: "button", className: Tabs_styles_1.tabsClasses.close, tabIndex: -1, "aria-label": typeof t.label === 'string' ? `Close ${t.label}` : 'Close', onClick: () => close(t.id), children: '\u00D7' }))] }, t.id));
                        }) }), overflow && ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("button", { type: "button", className: Tabs_styles_1.tabsClasses.button, tabIndex: -1, "aria-label": "Scroll tabs left", onClick: () => scroll(-1), children: '\u25C4' }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: Tabs_styles_1.tabsClasses.button, tabIndex: -1, "aria-label": "Scroll tabs right", onClick: () => scroll(1), children: '\u25BA' })] })), onAdd && ((0, jsx_runtime_1.jsx)("button", { type: "button", className: (0, utils_1.cx)(Tabs_styles_1.tabsClasses.button, 'w95-focusable'), "aria-label": "New tab", onClick: onAdd, children: "+" }))] }), tabs.filter((t) => isMounted(t.id)).map((t) => ((0, jsx_runtime_1.jsx)("div", { id: `${baseId}-panel-${t.id}`, role: "tabpanel", "aria-labelledby": `${baseId}-tab-${t.id}`, className: Tabs_styles_1.tabsClasses.panel, tabIndex: 0, hidden: t.id !== selected, children: t.content }, t.id))), !tabs.some((t) => t.id === selected) && (0, jsx_runtime_1.jsx)("div", { className: Tabs_styles_1.tabsClasses.panel })] }));
});
