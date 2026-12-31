import type { ForwardedRef, ReactElement } from 'react';
import type { AutocompleteProps } from './Autocomplete.types.js';
export declare const Autocomplete: <T, Multiple extends boolean | undefined = false, FreeText extends boolean | undefined = false>(props: AutocompleteProps<T, Multiple, FreeText> & {
    ref?: ForwardedRef<HTMLInputElement>;
}) => ReactElement;
