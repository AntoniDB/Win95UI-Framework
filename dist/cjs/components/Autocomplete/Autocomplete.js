"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Autocomplete = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const utils_1 = require("../../utils");
const matches_1 = require("../../internal/matches");
const useAnchor_1 = require("../../internal/useAnchor");
const useControlled_1 = require("../../internal/useControlled");
const useIsoLayoutEffect_1 = require("../../internal/useIsoLayoutEffect");
const useMergedRef_1 = require("../../internal/useMergedRef");
const usePortal_1 = require("../../internal/usePortal");
const Badge_1 = require("../Badge");
const TextField_styles_1 = require("../TextField/TextField.styles");
const Autocomplete_styles_1 = require("./Autocomplete.styles");
const LABELS = {
    noOptions: 'No matches',
    loading: 'Loading...',
    more: (hidden) => `${hidden} more: keep typing`,
    toggle: 'Show options',
    remove: (label) => `Remove ${label}`,
};
const LIST_HEIGHT = 200;
const PAGE = 8;
function AutocompleteInner({ options, getOptionLabel = String, getOptionKey = getOptionLabel, isOptionDisabled = () => false, value: valueProp, defaultValue, onChange, multiple, freeText, onSearch, searchDelay = 300, loading = false, filter, maxOptions = 200, label, error, fullWidth = false, labels, name, className, style, id: idProp, disabled = false, readOnly = false, placeholder, onKeyDown, onBlur, onMouseDown, onClick, 'aria-describedby': describedBy, ...rest }, ref) {
    const autoId = (0, react_1.useId)();
    const id = idProp ?? `w95-ac-${autoId}`;
    const errorId = error ? `${id}-error` : undefined;
    const text = { ...LABELS, ...labels };
    const canEdit = !disabled && !readOnly;
    const inputRef = (0, react_1.useRef)(null);
    const fieldRef = (0, react_1.useRef)(null);
    const listRef = (0, react_1.useRef)(null);
    const setInput = (0, useMergedRef_1.useMergedRef)(ref, inputRef);
    const [value, setValue] = (0, useControlled_1.useControlled)(valueProp, defaultValue ?? (multiple ? [] : null));
    // one shape for both cases
    const items = (multiple ? value : value === null ? [] : [value]);
    const isFree = (item) => !!freeText && typeof item === 'string' && !options.includes(item);
    const labelOf = (item) => (isFree(item) ? item : getOptionLabel(item));
    const keyOf = (item) => (isFree(item) ? item : getOptionKey(item));
    const chosenKeys = new Set(items.map(keyOf));
    const change = (next) => {
        const result = (multiple ? next : next[0] ?? null);
        setValue(result);
        onChange?.(result);
    };
    /* ---------- text and options ---------- */
    /** what is being typed; null when the field shows its value */
    const [draft, setDraft] = (0, react_1.useState)(null);
    const [isOpen, setOpen] = (0, react_1.useState)(false);
    /** typed, but not searched for yet: the options are still those of the previous text */
    const [isWaiting, setWaiting] = (0, react_1.useState)(false);
    const [active, setActive] = (0, react_1.useState)(-1);
    const shownText = draft ?? (multiple || !items.length ? '' : labelOf(items[0]));
    // opening the list of a field with a value shows all the options, not only that one
    const query = draft ?? '';
    const matching = (0, react_1.useMemo)(() => {
        if (!isOpen || filter === false || (!filter && onSearch) || !query.trim())
            return options;
        const matches = (0, matches_1.createMatcher)(query);
        return options.filter((option) => (filter ? filter(option, query) : matches(getOptionLabel(option))));
        // eslint-disable-next-line react-hooks/exhaustive-deps -- these functions are usually new on every render
    }, [options, query, isOpen, filter === false, !!onSearch]);
    const isLoading = loading || isWaiting;
    const shown = isLoading ? [] : matching.slice(0, maxOptions);
    const timer = (0, react_1.useRef)();
    const latestSearch = (0, react_1.useRef)(onSearch);
    (0, react_1.useEffect)(() => {
        latestSearch.current = onSearch;
    });
    (0, react_1.useEffect)(() => () => clearTimeout(timer.current), []);
    const searchFor = (wanted, delay) => {
        clearTimeout(timer.current);
        if (!onSearch)
            return;
        const run = () => {
            setWaiting(false);
            latestSearch.current?.(wanted);
        };
        if (!delay)
            return run();
        setWaiting(true);
        timer.current = setTimeout(run, delay);
    };
    const open = () => {
        if (!canEdit || isOpen)
            return;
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
    const choose = (option) => {
        if (isOptionDisabled(option))
            return;
        setDraft(null);
        if (!multiple) {
            close();
            if (!chosenKeys.has(getOptionKey(option)))
                change([option]);
            return;
        }
        const key = getOptionKey(option);
        change(chosenKeys.has(key) ? items.filter((item) => keyOf(item) !== key) : [...items, option]);
        if (draft)
            searchFor('', 0);
    };
    const remove = (index) => {
        change(items.filter((_, i) => i !== index));
        inputRef.current?.focus(); // the button that was pressed is gone
    };
    /** Takes the typed text as the answer, if it can be one. */
    const saveText = () => {
        if (draft === null)
            return;
        setDraft(null);
        const typed = draft.trim();
        if (!typed) {
            if (!multiple && items.length)
                change([]);
            return;
        }
        const same = (option) => getOptionLabel(option).toLowerCase() === typed.toLowerCase();
        const option = isLoading ? undefined : options.find((o) => same(o) && !isOptionDisabled(o));
        const answer = option ?? (freeText ? typed : undefined);
        if (answer === undefined || chosenKeys.has(keyOf(answer)))
            return;
        change(multiple ? [...items, answer] : [answer]);
    };
    const handleKeyDown = (e) => {
        onKeyDown?.(e);
        if (e.defaultPrevented || e.nativeEvent.isComposing || !canEdit)
            return;
        const goTo = (from, by) => {
            let next = Math.max(0, Math.min(shown.length - 1, from));
            while (shown[next] && isOptionDisabled(shown[next]))
                next += by;
            if (shown[next])
                setActive(next);
        };
        switch (e.key) {
            case 'ArrowDown':
                if (isOpen)
                    goTo(highlighted + 1, 1);
                else
                    open();
                break;
            case 'ArrowUp':
                if (isOpen)
                    goTo(highlighted < 0 ? shown.length - 1 : highlighted - 1, -1);
                else
                    open();
                break;
            case 'PageDown':
            case 'PageUp':
                if (!isOpen)
                    return;
                goTo(highlighted + (e.key === 'PageDown' ? PAGE : -PAGE), e.key === 'PageDown' ? -1 : 1);
                break;
            case 'Enter':
                // with nothing to choose or save, it is for the form
                if (isOpen && shown[highlighted])
                    choose(shown[highlighted]);
                else if (draft !== null && freeText) {
                    saveText();
                    close();
                }
                else if (!isOpen)
                    return;
                else if (!isLoading)
                    close(); // the answer to what was typed is on its way
                break;
            case 'Escape':
                // it must not close the dialog too
                if (!isOpen && draft === null)
                    return;
                if (!isOpen)
                    setDraft(null);
                close();
                break;
            case 'Backspace':
                if (!multiple || shownText || !items.length)
                    return;
                remove(items.length - 1);
                break;
            default:
                return;
        }
        e.preventDefault();
    };
    /* ---------- list ---------- */
    const portal = (0, usePortal_1.usePortal)();
    const place = (0, useAnchor_1.useAnchor)(isOpen && !!portal, fieldRef, LIST_HEIGHT);
    (0, useIsoLayoutEffect_1.useIsoLayoutEffect)(() => {
        const list = listRef.current;
        const option = highlighted < 0 ? null : list?.children[highlighted];
        if (!list || !option)
            return;
        if (option.offsetTop < list.scrollTop)
            list.scrollTop = option.offsetTop;
        else if (option.offsetTop + option.offsetHeight > list.scrollTop + list.clientHeight) {
            list.scrollTop = option.offsetTop + option.offsetHeight - list.clientHeight;
        }
    }, [highlighted, place]);
    // with free text, finding nothing is not a problem to tell about
    const isListShown = isOpen && (isLoading || shown.length > 0 || !freeText);
    const popup = isListShown && portal && (
    // pressing the list, or its scrollbar, must not take the focus out of the field
    (0, jsx_runtime_1.jsxs)("div", { className: Autocomplete_styles_1.autocompleteClasses.popup, style: place, onMouseDown: (e) => e.preventDefault(), children: [(0, jsx_runtime_1.jsx)("ul", { ref: listRef, id: `${id}-list`, role: "listbox", "aria-label": label ?? rest['aria-label'], "aria-multiselectable": multiple || undefined, className: Autocomplete_styles_1.autocompleteClasses.list, hidden: !shown.length, children: shown.map((option, i) => {
                    const isChosen = chosenKeys.has(getOptionKey(option));
                    return ((0, jsx_runtime_1.jsxs)("li", { id: `${id}-${i}`, role: "option", "aria-selected": isChosen, "aria-disabled": isOptionDisabled(option) || undefined, className: (0, utils_1.cx)(Autocomplete_styles_1.autocompleteClasses.option, i === highlighted && Autocomplete_styles_1.autocompleteClasses.optionActive, isOptionDisabled(option) && Autocomplete_styles_1.autocompleteClasses.optionDisabled), 
                        // not onPointerEnter: it also comes when the list scrolls under a still pointer
                        onPointerMove: () => i !== highlighted && !isOptionDisabled(option) && setActive(i), onClick: () => choose(option), children: [multiple && (0, jsx_runtime_1.jsx)("span", { className: Autocomplete_styles_1.autocompleteClasses.check, "aria-hidden": "true", children: isChosen ? '\u2713' : '' }), getOptionLabel(option)] }, getOptionKey(option)));
                }) }), (isLoading || !shown.length || matching.length > shown.length) && ((0, jsx_runtime_1.jsx)("div", { className: Autocomplete_styles_1.autocompleteClasses.message, role: "status", children: isLoading ? text.loading : shown.length ? text.more(matching.length - shown.length) : text.noOptions }))] }));
    const wasFocused = (0, react_1.useRef)(false);
    return ((0, jsx_runtime_1.jsxs)("div", { className: (0, utils_1.cx)(TextField_styles_1.textFieldClasses.root, fullWidth && TextField_styles_1.textFieldClasses.fullWidth, className), style: style, children: [label && (0, jsx_runtime_1.jsx)("label", { htmlFor: id, className: TextField_styles_1.textFieldClasses.label, children: label }), (0, jsx_runtime_1.jsxs)("div", { ref: fieldRef, className: (0, utils_1.cx)(Autocomplete_styles_1.autocompleteClasses.field, disabled && Autocomplete_styles_1.autocompleteClasses.disabled), onMouseDown: (e) => {
                    if (e.target === inputRef.current)
                        return;
                    e.preventDefault();
                    if (!disabled)
                        inputRef.current?.focus();
                }, children: [multiple &&
                        items.map((item, i) => ((0, jsx_runtime_1.jsx)(Badge_1.Badge, { className: Autocomplete_styles_1.autocompleteClasses.tag, deleteLabel: text.remove(labelOf(item)), onDelete: canEdit ? () => remove(i) : undefined, children: labelOf(item) }, keyOf(item)))), (0, jsx_runtime_1.jsx)("input", { ref: setInput, id: id, type: "text", role: "combobox", autoComplete: "off", spellCheck: false, ...rest, placeholder: multiple && items.length ? undefined : placeholder, disabled: disabled, readOnly: readOnly, className: Autocomplete_styles_1.autocompleteClasses.input, value: shownText, "aria-expanded": isListShown, "aria-controls": isListShown ? `${id}-list` : undefined, "aria-autocomplete": "list", "aria-activedescendant": isListShown && highlighted >= 0 ? `${id}-${highlighted}` : undefined, "aria-invalid": error ? true : undefined, "aria-describedby": [describedBy, errorId].filter(Boolean).join(' ') || undefined, onChange: (e) => {
                            setDraft(e.target.value);
                            setOpen(true);
                            setActive(-1);
                            searchFor(e.target.value, searchDelay);
                        }, onKeyDown: handleKeyDown, onMouseDown: (e) => {
                            wasFocused.current = document.activeElement === e.currentTarget;
                            onMouseDown?.(e);
                        }, onClick: (e) => {
                            // so that typing replaces the value, as when coming with Tab
                            if (!wasFocused.current)
                                e.currentTarget.select();
                            open();
                            onClick?.(e);
                        }, onBlur: (e) => {
                            saveText();
                            close();
                            onBlur?.(e);
                        } }), (0, jsx_runtime_1.jsx)("button", { type: "button", tabIndex: -1, className: Autocomplete_styles_1.autocompleteClasses.arrow, "aria-label": text.toggle, disabled: !canEdit, onClick: () => (isOpen ? close() : open()) })] }), name && items.map((item) => (0, jsx_runtime_1.jsx)("input", { type: "hidden", name: name, value: keyOf(item), disabled: disabled }, keyOf(item))), error && (0, jsx_runtime_1.jsx)("span", { id: errorId, className: TextField_styles_1.textFieldClasses.error, role: "alert", children: error }), popup && portal?.(popup)] }));
}
exports.Autocomplete = (0, react_1.forwardRef)(AutocompleteInner);
