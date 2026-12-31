import type { InputHTMLAttributes, ReactNode } from 'react';
export interface AutocompleteLabels {
    noOptions: ReactNode;
    loading: ReactNode;
    /** when not all the options are drawn */
    more: (hidden: number) => ReactNode;
    /** name of the arrow button */
    toggle: string;
    /** name of the button that removes one of several values */
    remove: (label: string) => string;
}
type Item<T, FreeText> = FreeText extends true ? T | string : T;
export type AutocompleteValue<T, Multiple = false, FreeText = false> = Multiple extends true ? Item<T, FreeText>[] : Item<T, FreeText> | null;
export interface AutocompleteProps<T, Multiple extends boolean | undefined = false, FreeText extends boolean | undefined = false> extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size' | 'value' | 'defaultValue' | 'onChange' | 'multiple'> {
    options: T[];
    /** text of an option. Not needed if the options are texts */
    getOptionLabel?: (option: T) => string;
    /** tells options apart (default: their text) */
    getOptionKey?: (option: T) => string;
    isOptionDisabled?: (option: T) => boolean;
    value?: AutocompleteValue<T, Multiple, FreeText>;
    defaultValue?: AutocompleteValue<T, Multiple, FreeText>;
    onChange?: (value: AutocompleteValue<T, Multiple, FreeText>) => void;
    /** several values */
    multiple?: Multiple;
    /** accept texts that are not an option */
    freeText?: FreeText;
    /** what has been typed, once it pauses, and `''` when the list opens: load the `options` for it */
    onSearch?: (text: string) => void;
    /** ms of pause before `onSearch` (default 300) */
    searchDelay?: number;
    loading?: boolean;
    /**
     * Which options go with a text. By default the ones that contain it, or all of
     * them (`false`) with `onSearch`, as they come already filtered.
     */
    filter?: false | ((option: T, text: string) => boolean);
    /** drawn at once (default 200) */
    maxOptions?: number;
    label?: string;
    error?: string;
    fullWidth?: boolean;
    labels?: Partial<AutocompleteLabels>;
}
export {};
