import { useState } from 'react';

/** Value of a component that can be controlled (`value` given) or keep its own. */
export function useControlled<T>(value: T | undefined, initial: T): [T, (next: T) => void] {
  const [internal, setInternal] = useState(initial);
  return [value === undefined ? internal : value, setInternal];
}
