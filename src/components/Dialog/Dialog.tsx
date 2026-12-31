import { forwardRef, useRef } from 'react';
import { Window } from '../Window';
import { cx } from '../../utils';
import { useDismiss } from '../../internal/useDismiss';
import { useMergedRef } from '../../internal/useMergedRef';
import { getFocusable, useModalFocus } from '../../internal/useModalFocus';
import { dialogClasses as c } from './Dialog.styles';
import type { DialogProps } from './Dialog.types';

export const Dialog = forwardRef<HTMLDivElement, DialogProps>(function Dialog(
  { open, title, onClose, children, footer, width, className, ...rest },
  ref
) {
  const windowRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const footerRef = useRef<HTMLDivElement>(null);
  const setWindow = useMergedRef(ref, windowRef);

  const { startGuard, endGuard } = useModalFocus(
    open,
    windowRef,
    () => getFocusable(contentRef.current)[0] ?? getFocusable(footerRef.current)[0]
  );
  useDismiss({ active: open, ref: windowRef, onEscape: onClose });

  if (!open) return null;

  return (
    <div
      className={c.overlay}
      // pressing the backdrop must not take focus out of the dialog
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) e.preventDefault();
      }}
    >
      {startGuard}
      <Window
        ref={setWindow}
        aria-modal="true"
        tabIndex={-1}
        title={title}
        closable={!!onClose}
        onClose={onClose}
        width={width}
        className={cx(c.root, className)}
        {...rest}
      >
        <div ref={contentRef} className={c.content}>{children}</div>
        {footer && <div ref={footerRef} className={c.footer}>{footer}</div>}
      </Window>
      {endGuard}
    </div>
  );
});
