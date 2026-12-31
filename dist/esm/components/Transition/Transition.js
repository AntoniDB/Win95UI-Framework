import { jsx as _jsx } from "react/jsx-runtime";
import { forwardRef, useEffect, useRef, useState } from 'react';
import { cx } from '../../utils.js';
import { useIsoLayoutEffect } from '../../internal/useIsoLayoutEffect.js';
import { useMergedRef } from '../../internal/useMergedRef.js';
import { transitionClasses as c } from './Transition.styles.js';
const prefersNoMotion = () => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const Transition = forwardRef(function Transition({ in: isIn, type = 'fade', direction = 'down', duration = 200, appear = false, unmountOnExit = false, onEntered, onExited, className, style, children, ...rest }, ref) {
    const rootRef = useRef(null);
    const setRoot = useMergedRef(ref, rootRef);
    const [phase, setPhase] = useState(isIn && !appear ? 'entered' : 'exited');
    const latest = useRef({ phase, duration, onEntered, onExited });
    useIsoLayoutEffect(() => {
        latest.current = { phase, duration, onEntered, onExited };
    });
    // Before painting: the hidden children are already in the page, so they move from there.
    useIsoLayoutEffect(() => {
        const end = isIn ? 'entered' : 'exited';
        if (latest.current.phase === end)
            return;
        rootRef.current?.getBoundingClientRect(); // the browser must know where they start from
        setPhase(isIn ? 'entering' : 'exiting');
    }, [isIn]);
    // By time, not by the event of the browser, which does not come if the page is hidden or it does not move.
    useEffect(() => {
        if (phase !== 'entering' && phase !== 'exiting')
            return;
        const timer = setTimeout(() => {
            setPhase(phase === 'entering' ? 'entered' : 'exited');
            if (phase === 'entering')
                latest.current.onEntered?.();
            else
                latest.current.onExited?.();
        }, prefersNoMotion() ? 0 : latest.current.duration);
        return () => clearTimeout(timer);
    }, [phase]);
    if (!isIn && phase === 'exited' && unmountOnExit)
        return null;
    return (_jsx("div", { ref: setRoot, className: cx(c.root, `${c.root}--${type}`, type === 'slide' && `${c.root}--${direction}`, (phase === 'exited' || phase === 'exiting') && c.out, phase === 'exited' && c.hidden, phase !== 'entered' && c.moving, className), style: { '--w95-transition-duration': `${duration}ms`, ...style }, ...rest, children: _jsx("div", { className: c.content, children: children }) }));
});
