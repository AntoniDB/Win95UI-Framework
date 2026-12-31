import type { HTMLAttributes, ReactNode } from 'react';
export interface RatingLabels {
    /** name of each choice, and of the whole rating when it is read-only */
    value: (value: number, max: number) => string;
    /** a read-only rating without a value */
    empty: string;
}
export interface RatingProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue' | 'children'> {
    /** null: not rated */
    value?: number | null;
    defaultValue?: number | null;
    /** clicking the current value again, or Delete, clears it: `null` */
    onChange?: (value: number | null) => void;
    /** number of stars (default 5) */
    max?: number;
    /** 0.5 to choose half stars (default 1) */
    precision?: 1 | 0.5;
    /** shows any value, such as an average of 3.7 */
    readOnly?: boolean;
    disabled?: boolean;
    /** name of the field in a form */
    name?: string;
    /** instead of the star */
    icon?: ReactNode;
    emptyIcon?: ReactNode;
    labels?: Partial<RatingLabels>;
}
