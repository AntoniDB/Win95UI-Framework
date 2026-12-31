import { jsx as _jsx } from "react/jsx-runtime";
import { forwardRef, useEffect, useRef, useState } from 'react';
import { Annotation, Compartment, EditorState } from '@codemirror/state';
import { EditorView, highlightSpecialChars, keymap, lineNumbers } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { bracketMatching, defaultHighlightStyle, indentOnInput, syntaxHighlighting } from '@codemirror/language';
import { cx } from '../../utils.js';
import { useMergedRef } from '../../internal/useMergedRef.js';
import { codeEditorClasses as c } from './CodeEditor.styles.js';
const externalChange = Annotation.define();
const NO_EXTENSIONS = [];
const baseExtensions = [
    lineNumbers(),
    highlightSpecialChars(),
    history(),
    indentOnInput(),
    bracketMatching(),
    syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
    keymap.of([...defaultKeymap, ...historyKeymap]),
];
const settings = (readOnly, label) => [
    EditorState.readOnly.of(readOnly),
    EditorView.contentAttributes.of(label ? { 'aria-label': label } : {}),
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
export const CodeEditor = forwardRef(function CodeEditor({ value, onChange, extensions = NO_EXTENSIONS, readOnly = false, height = '100%', onReady, className, style, 'aria-label': ariaLabel, ...rest }, ref) {
    const hostRef = useRef(null);
    const setHost = useMergedRef(ref, hostRef);
    const viewRef = useRef(null);
    const [slots] = useState(() => ({ extensions: new Compartment(), settings: new Compartment() }));
    const latest = useRef({ value, onChange, extensions, readOnly, onReady, ariaLabel });
    const applied = useRef(extensions);
    useEffect(() => {
        latest.current = { value, onChange, extensions, readOnly, onReady, ariaLabel };
    });
    useEffect(() => {
        if (!hostRef.current)
            return;
        const initial = latest.current;
        applied.current = initial.extensions;
        const view = new EditorView({
            parent: hostRef.current,
            state: EditorState.create({
                doc: initial.value ?? '',
                extensions: [
                    // first, so the app's keymaps win over the built-in ones
                    slots.extensions.of(initial.extensions),
                    slots.settings.of(settings(initial.readOnly, initial.ariaLabel)),
                    baseExtensions,
                    EditorView.updateListener.of((update) => {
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
    useEffect(() => {
        const view = viewRef.current;
        if (!view || value === undefined)
            return;
        const next = value.replace(/\r\n?/g, '\n'); // CodeMirror's own line endings
        const current = view.state.doc.toString();
        if (next === current)
            return;
        view.dispatch({ changes: diff(current, next), annotations: externalChange.of(true) });
    }, [value]);
    useEffect(() => {
        if (sameItems(applied.current, extensions))
            return;
        applied.current = extensions;
        viewRef.current?.dispatch({ effects: slots.extensions.reconfigure(extensions) });
    }, [extensions, slots]);
    useEffect(() => {
        viewRef.current?.dispatch({ effects: slots.settings.reconfigure(settings(readOnly, ariaLabel)) });
    }, [readOnly, ariaLabel, slots]);
    return (_jsx("div", { ref: setHost, className: cx(c.root, readOnly && c.readOnly, className), style: { height, ...style }, ...rest }));
});
