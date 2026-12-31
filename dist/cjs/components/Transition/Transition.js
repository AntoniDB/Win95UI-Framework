"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Transition = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const utils_1 = require("../../utils");
const useIsoLayoutEffect_1 = require("../../internal/useIsoLayoutEffect");
const useMergedRef_1 = require("../../internal/useMergedRef");
const Transition_styles_1 = require("./Transition.styles");
const prefersNoMotion = () => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
exports.Transition = (0, react_1.forwardRef)(function Transition({ in: isIn, type = 'fade', direction = 'down', duration = 200, appear = false, unmountOnExit = false, onEntered, onExited, className, style, children, ...rest }, ref) {
    const rootRef = (0, react_1.useRef)(null);
    const setRoot = (0, useMergedRef_1.useMergedRef)(ref, rootRef);
    const [phase, setPhase] = (0, react_1.useState)(isIn && !appear ? 'entered' : 'exited');
    const latest = (0, react_1.useRef)({ phase, duration, onEntered, onExited });
    (0, useIsoLayoutEffect_1.useIsoLayoutEffect)(() => {
        latest.current = { phase, duration, onEntered, onExited };
    });
    // Before painting: the hidden children are already in the page, so they move from there.
    (0, useIsoLayoutEffect_1.useIsoLayoutEffect)(() => {
        const end = isIn ? 'entered' : 'exited';
        if (latest.current.phase === end)
            return;
        rootRef.current?.getBoundingClientRect(); // the browser must know where they start from
        setPhase(isIn ? 'entering' : 'exiting');
    }, [isIn]);
    // By time, not by the event of the browser, which does not come if the page is hidden or it does not move.
    (0, react_1.useEffect)(() => {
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
    return ((0, jsx_runtime_1.jsx)("div", { ref: setRoot, className: (0, utils_1.cx)(Transition_styles_1.transitionClasses.root, `${Transition_styles_1.transitionClasses.root}--${type}`, type === 'slide' && `${Transition_styles_1.transitionClasses.root}--${direction}`, (phase === 'exited' || phase === 'exiting') && Transition_styles_1.transitionClasses.out, phase === 'exited' && Transition_styles_1.transitionClasses.hidden, phase !== 'entered' && Transition_styles_1.transitionClasses.moving, className), style: { '--w95-transition-duration': `${duration}ms`, ...style }, ...rest, children: (0, jsx_runtime_1.jsx)("div", { className: Transition_styles_1.transitionClasses.content, children: children }) }));
});
