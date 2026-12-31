import type { HTMLAttributes } from 'react';
import type { Extension } from '@codemirror/state';
import type { EditorView } from '@codemirror/view';
export interface CodeEditorProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'children'> {
    value?: string;
    /** called on user edits, not when `value` changes from outside */
    onChange?: (value: string) => void;
    /**
     * CodeMirror 6 extensions: language, autocompletion, keymaps... They take
     * precedence over the built-in ones. Keep the array's items stable (module
     * constant or useMemo): new instances reconfigure the editor.
     */
    extensions?: Extension[];
    readOnly?: boolean;
    /** default '100%' */
    height?: number | string;
    /** called once the view is mounted, to focus it, read the selection, etc. */
    onReady?: (view: EditorView) => void;
}
