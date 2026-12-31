import { useEffect, useLayoutEffect } from 'react';

/** useLayoutEffect without React 18's warning when rendering on the server. */
export const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;
