import { forwardRef, useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { cx } from '../../utils';
import { useIsoLayoutEffect } from '../../internal/useIsoLayoutEffect';
import { useMergedRef } from '../../internal/useMergedRef';
import { transitionClasses as c } from './Transition.styles';
import type { TransitionProps } from './Transition.types';

type Phase = 'entering' | 'entered' | 'exiting' | 'exited';

const prefersNoMotion = () =>
  typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const Transition = forwardRef<HTMLDivElement, TransitionProps>(function Transition(
  {
    in: isIn,
    type = 'fade',
    direction = 'down',
    duration = 200,
    appear = false,
    unmountOnExit = false,
    onEntered,
    onExited,
    className,
    style,
    children,
    ...rest
  },
  ref
) {
  const rootRef = useRef<HTMLDivElement>(null);
  const setRoot = useMergedRef(ref, rootRef);
  const [phase, setPhase] = useState<Phase>(isIn && !appear ? 'entered' : 'exited');

  const latest = useRef({ phase, duration, onEntered, onExited });
  useIsoLayoutEffect(() => {
    latest.current = { phase, duration, onEntered, onExited };
  });

  // Before painting: the hidden children are already in the page, so they move from there.
  useIsoLayoutEffect(() => {
    const end = isIn ? 'entered' : 'exited';
    if (latest.current.phase === end) return;
    rootRef.current?.getBoundingClientRect(); // the browser must know where they start from
    setPhase(isIn ? 'entering' : 'exiting');
  }, [isIn]);

  // By time, not by the event of the browser, which does not come if the page is hidden or it does not move.
  useEffect(() => {
    if (phase !== 'entering' && phase !== 'exiting') return;
    const timer = setTimeout(
      () => {
        setPhase(phase === 'entering' ? 'entered' : 'exited');
        if (phase === 'entering') latest.current.onEntered?.();
        else latest.current.onExited?.();
      },
      prefersNoMotion() ? 0 : latest.current.duration
    );
    return () => clearTimeout(timer);
  }, [phase]);

  if (!isIn && phase === 'exited' && unmountOnExit) return null;

  return (
    <div
      ref={setRoot}
      className={cx(
        c.root,
        `${c.root}--${type}`,
        type === 'slide' && `${c.root}--${direction}`,
        (phase === 'exited' || phase === 'exiting') && c.out,
        phase === 'exited' && c.hidden,
        phase !== 'entered' && c.moving,
        className
      )}
      style={{ '--w95-transition-duration': `${duration}ms`, ...style } as CSSProperties}
      {...rest}
    >
      <div className={c.content}>{children}</div>
    </div>
  );
});
