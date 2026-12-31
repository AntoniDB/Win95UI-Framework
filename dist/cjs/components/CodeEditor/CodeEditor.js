"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CodeEditor = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const state_1 = require("@codemirror/state");
const view_1 = require("@codemirror/view");
const commands_1 = require("@codemirror/commands");
const language_1 = require("@codemirror/language");
const utils_1 = require("../../utils");
const useMergedRef_1 = require("../../internal/useMergedRef");
const CodeEditor_styles_1 = require("./CodeEditor.styles");
const externalChange = state_1.Annotation.define();
const NO_EXTENSIONS = [];
const baseExtensions = [
    (0, view_1.lineNumbers)(),
    (0, view_1.highlightSpecialChars)(),
    (0, commands_1.history)(),
    (0, language_1.indentOnInput)(),
    (0, language_1.bracketMatching)(),
    (0, language_1.syntaxHighlighting)(language_1.defaultHighlightStyle, { fallback: true }),
    view_1.keymap.of([...commands_1.defaultKeymap, ...commands_1.historyKeymap]),
];
const settings = (readOnly, label) => [
    state_1.EditorState.readOnly.of(readOnly),
    view_1.EditorView.contentAttributes.of(label ? { 'aria-label': label } : {}),
];
/** Smallest single replacement that turns `from` into `to`, so the cursor stays put where it can. */
function diff(from, to) {
    const max = Math.min(from.length, to.length);
    let start = 0;
    while (start < max && from[start] === to[start])
        start += 1;
    let end = 0;
    while (end < max - start && from[from.length - 1 - end] === to[to.length - 1 - end])
        end += 1;
    return { from: start, to: from.length - end, insert: to.slice(start, to.length - end) };
}
const sameItems = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
exports.CodeEditor = (0, react_1.forwardRef)(function CodeEditor({ value, onChange, extensions = NO_EXTENSIONS, readOnly = false, height = '100%', onReady, className, style, 'aria-label': ariaLabel, ...rest }, ref) {
    const hostRef = (0, react_1.useRef)(null);
    const setHost = (0, useMergedRef_1.useMergedRef)(ref, hostRef);
    const viewRef = (0, react_1.useRef)(null);
    const [slots] = (0, react_1.useState)(() => ({ extensions: new state_1.Compartment(), settings: new state_1.Compartment() }));
    const latest = (0, react_1.useRef)({ value, onChange, extensions, readOnly, onReady, ariaLabel });
    const applied = (0, react_1.useRef)(extensions);
    (0, react_1.useEffect)(() => {
        latest.current = { value, onChange, extensions, readOnly, onReady, ariaLabel };
    });
    (0, react_1.useEffect)(() => {
        if (!hostRef.current)
            return;
        const initial = latest.current;
        applied.current = initial.extensions;
        const view = new view_1.EditorView({
            parent: hostRef.current,
            state: state_1.EditorState.create({
                doc: initial.value ?? '',
                extensions: [
                    // first, so the app's keymaps win over the built-in ones
                    slots.extensions.of(initial.extensions),
                    slots.settings.of(settings(initial.readOnly, initial.ariaLabel)),
                    baseExtensions,
                    view_1.EditorView.updateListener.of((update) => {
                        if (!update.docChanged)
                            return;
                        if (update.transactions.some((tr) => tr.annotation(externalChange)))
                            return;
                        latest.current.onChange?.(update.state.doc.toString());
                    }),
                ],
            }),
        });
        viewRef.current = view;
        initial.onReady?.(view);
        return () => {
            viewRef.current = null;
            view.destroy();
        };
    }, [slots]);
    (0, react_1.useEffect)(() => {
        const view = viewRef.current;
        if (!view || value === undefined)
            return;
        const next = value.replace(/\r\n?/g, '\n'); // CodeMirror's own line endings
        const current = view.state.doc.toString();
        if (next === current)
            return;
        view.dispatch({ changes: diff(current, next), annotations: externalChange.of(true) });
    }, [value]);
    (0, react_1.useEffect)(() => {
        if (sameItems(applied.current, extensions))
            return;
        applied.current = extensions;
        viewRef.current?.dispatch({ effects: slots.extensions.reconfigure(extensions) });
    }, [extensions, slots]);
    (0, react_1.useEffect)(() => {
        viewRef.current?.dispatch({ effects: slots.settings.reconfigure(settings(readOnly, ariaLabel)) });
    }, [readOnly, ariaLabel, slots]);
    return ((0, jsx_runtime_1.jsx)("div", { ref: setHost, className: (0, utils_1.cx)(CodeEditor_styles_1.codeEditorClasses.root, readOnly && CodeEditor_styles_1.codeEditorClasses.readOnly, className), style: { height, ...style }, ...rest }));
});
