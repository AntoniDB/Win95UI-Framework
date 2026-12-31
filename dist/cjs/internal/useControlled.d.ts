/** Value of a component that can be controlled (`value` given) or keep its own. */
export declare function useControlled<T>(value: T | undefined, initial: T): [T, (next: T) => void];
