import type { InputHTMLAttributes } from 'react';
export interface NumberFieldLabels {
    increase: string;
    decrease: string;
}
export interface NumberFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size' | 'value' | 'defaultValue' | 'onChange' | 'min' | 'max' | 'step'> {
    label?: string;
    error?: string;
    fullWidth?: boolean;
    /** null: empty */
    value?: number | null;
    defaultValue?: number | null;
    /** called on Enter, on leaving the field and with the arrows, not on every key */
    onChange?: (value: number | null) => void;
    min?: number;
    max?: number;
    /** of the arrows; PageUp and PageDown move ten steps (default 1) */
    step?: number;
    /** number of decimals, always shown. Without it, as many as typed */
    precision?: number;
    labels?: Partial<NumberFieldLabels>;
}
