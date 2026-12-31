"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NumberField = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const utils_1 = require("../../utils");
const useControlled_1 = require("../../internal/useControlled");
const useMergedRef_1 = require("../../internal/useMergedRef");
const TextField_styles_1 = require("../TextField/TextField.styles");
const number_1 = require("./number");
const NumberField_styles_1 = require("./NumberField.styles");
/** ms until an arrow held down starts to repeat, and between repetitions */
const REPEAT = { delay: 400, every: 60 };
exports.NumberField = (0, react_1.forwardRef)(function NumberField({ label, error, fullWidth = false, value: valueProp, defaultValue = null, onChange, min = -Infinity, max = Infinity, step = 1, precision, labels, className, style, id: idProp, disabled, readOnly, onKeyDown, onBlur, 'aria-describedby': describedBy, ...rest }, ref) {
    const autoId = (0, react_1.useId)();
    const id = idProp ?? `w95-nf-${autoId}`;
    const errorId = error ? `${id}-error` : undefined;
    const inputRef = (0, react_1.useRef)(null);
    const setInput = (0, useMergedRef_1.useMergedRef)(ref, inputRef);
    const [value, setValue] = (0, useControlled_1.useControlled)(valueProp, defaultValue);
    /** what is being typed; null when the field shows its value */
    const [draft, setDraft] = (0, react_1.useState)(null);
    const canEdit = !disabled && !readOnly;
    const format = (n) => (n === null ? '' : precision === undefined ? String(n) : n.toFixed(precision));
    /** false: it was already there */
    const save = (next) => {
        const valid = next === null ? null : Math.max(min, Math.min(max, precision === undefined ? next : (0, number_1.round)(next, precision)));
        setDraft(null);
        if (valid === value)
            return false;
        setValue(valid);
        onChange?.(valid);
        return true;
    };
    /** number typed so far, or the value if it is not a number */
    const typed = () => {
        if (draft === null)
            return value;
        return draft.trim() === '' ? null : (0, number_1.parseNumber)(draft) ?? value;
    };
    const move = (steps) => {
        if (!canEdit)
            return false;
        const from = typed() ?? 0;
        // without the binary noise of 0.1 + 0.2
        return save((0, number_1.round)(from + steps * step, Math.max((0, number_1.decimalsOf)(from), (0, number_1.decimalsOf)(step))));
    };
    const latestMove = (0, react_1.useRef)(move);
    (0, react_1.useEffect)(() => {
        latestMove.current = move;
    });
    const stopRepeating = (0, react_1.useRef)();
    (0, react_1.useEffect)(() => () => stopRepeating.current?.(), []);
    const hold = (e, direction) => {
        if (e.button !== 0)
            return;
        e.preventDefault(); // the focus stays in the field
        if (e.pointerType !== 'touch')
            inputRef.current?.focus();
        stopRepeating.current?.();
        latestMove.current(direction);
        let timer = window.setTimeout(function repeat() {
            if (!latestMove.current(direction))
                return stop(); // it reached the limit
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
    const handleKeyDown = (e) => {
        onKeyDown?.(e);
        if (e.defaultPrevented || e.nativeEvent.isComposing || e.ctrlKey || e.metaKey || e.altKey)
            return;
        const steps = { ArrowUp: 1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key];
        if (steps) {
            e.preventDefault();
            move(steps);
        }
        else if (e.key === 'Enter') {
            if (draft !== null)
                save(typed());
        }
        else if (e.key === 'Escape' && draft !== null) {
            e.preventDefault(); // discards; it must not close the dialog too
            setDraft(null);
        }
    };
    const arrow = (direction) => ((0, jsx_runtime_1.jsx)("button", { type: "button", tabIndex: -1, "aria-label": direction === 1 ? labels?.increase ?? 'Increase' : labels?.decrease ?? 'Decrease', "aria-controls": id, disabled: !canEdit, "aria-disabled": (value !== null && draft === null && (direction === 1 ? value >= max : value <= min)) || undefined, className: (0, utils_1.cx)(NumberField_styles_1.numberFieldClasses.arrow, direction === 1 ? NumberField_styles_1.numberFieldClasses.up : NumberField_styles_1.numberFieldClasses.down), onPointerDown: (e) => hold(e, direction), onMouseDown: (e) => e.preventDefault(), onClick: (e) => {
            if (e.detail === 0)
                move(direction); // pressed by a screen reader
        } }));
    return ((0, jsx_runtime_1.jsxs)("div", { className: (0, utils_1.cx)(TextField_styles_1.textFieldClasses.root, fullWidth && TextField_styles_1.textFieldClasses.fullWidth, className), style: style, children: [label && (0, jsx_runtime_1.jsx)("label", { htmlFor: id, className: TextField_styles_1.textFieldClasses.label, children: label }), (0, jsx_runtime_1.jsxs)("span", { className: NumberField_styles_1.numberFieldClasses.wrap, children: [(0, jsx_runtime_1.jsx)("input", { ref: setInput, id: id, type: "text", role: "spinbutton", autoComplete: "off", 
                        // the numeric keyboards of phones have no minus sign
                        inputMode: min < 0 ? 'text' : precision === 0 ? 'numeric' : 'decimal', ...rest, disabled: disabled, readOnly: readOnly, className: (0, utils_1.cx)(TextField_styles_1.textFieldClasses.input, NumberField_styles_1.numberFieldClasses.input), value: draft ?? format(value), "aria-valuenow": value ?? undefined, "aria-valuemin": Number.isFinite(min) ? min : undefined, "aria-valuemax": Number.isFinite(max) ? max : undefined, "aria-invalid": error ? true : undefined, "aria-describedby": [describedBy, errorId].filter(Boolean).join(' ') || undefined, onChange: (e) => setDraft(e.target.value), onKeyDown: handleKeyDown, onBlur: (e) => {
                            if (draft !== null)
                                save(typed());
                            onBlur?.(e);
                        } }), (0, jsx_runtime_1.jsxs)("span", { className: NumberField_styles_1.numberFieldClasses.arrows, children: [arrow(1), arrow(-1)] })] }), error && (0, jsx_runtime_1.jsx)("span", { id: errorId, className: TextField_styles_1.textFieldClasses.error, role: "alert", children: error })] }));
});
