import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';

interface Layer {
  ref: RefObject<HTMLElement>;
}

export interface UseDismissOptions {
  /** whether the layer is currently open */
  active: boolean;
  ref: RefObject<HTMLElement>;
  onEscape?: () => void;
  /** pointer pressed outside of `ref` */
  onOutside?: () => void;
  /** elements outside of `ref` that must not dismiss the layer */
  isInside?: (target: Element) => boolean;
}

const layers: Layer[] = [];

/**
 * The most recently opened layer that does not contain another open one.
 * The containment check covers nested layers that open in the same commit,
 * where the inner one registers first.
 */
function topLayer(): Layer | undefined {
  return layers
    .filter((l) => !layers.some((other) => other !== l && !!l.ref.current?.contains(other.ref.current)))
    .pop();
}

/** Closes a popup or modal with Escape (topmost layer only) and/or an outside press. */
export function useDismiss({ active, ref, onEscape, onOutside, isInside }: UseDismissOptions): void {
  const latest = useRef({ onEscape, onOutside, isInside });
  useEffect(() => {
    latest.current = { onEscape, onOutside, isInside };
  });

  useEffect(() => {
    if (!active) return;
    const layer: Layer = { ref };
    layers.push(layer);

    const onKeyDown = (e: KeyboardEvent) => {
      // defaultPrevented: something inside (e.g. an autocomplete list) or a layer above already used it
      if (e.key !== 'Escape' || e.defaultPrevented || e.isComposing) return;
      if (topLayer() !== layer) return;
      e.preventDefault();
      latest.current.onEscape?.();
    };
    const onPointerDown = (e: PointerEvent) => {
      const { onOutside: dismiss, isInside: inside } = latest.current;
      if (!dismiss || !(e.target instanceof Element)) return;
      if (ref.current?.contains(e.target) || inside?.(e.target)) return;
      dismiss();
    };

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => {
      layers.splice(layers.indexOf(layer), 1);
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown, true);
    };
  }, [active, ref]);
}
