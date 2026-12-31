import { forwardRef, useRef } from 'react';
import { Menu } from '../Menu';
import { cx } from '../../utils';
import { useDismiss } from '../../internal/useDismiss';
import { useMergedRef } from '../../internal/useMergedRef';
import { taskbarClasses } from '../Taskbar/Taskbar.styles';
import { startMenuClasses as c } from './StartMenu.styles';
import type { StartMenuProps } from './StartMenu.types';

export const StartMenu = forwardRef<HTMLDivElement, StartMenuProps>(function StartMenu(
  { open, items, onSelect, onClose, brand = 'Windows 95', anchorRef, className, ...rest },
  ref
) {
  const rootRef = useRef<HTMLDivElement>(null);
  const setRoot = useMergedRef(ref, rootRef);
  useDismiss({
    active: open,
    ref: rootRef,
    onEscape: onClose,
    onOutside: onClose,
    // the button that toggles the menu closes it by itself; closing here too would make its click reopen it
    isInside: (target) => !!target.closest(`.${taskbarClasses.start}`) || !!anchorRef?.current?.contains(target),
  });

  if (!open) return null;
  return (
    <div ref={setRoot} className={cx(c.root, className)} role="menu" aria-label="Start menu" {...rest}>
      <span className={c.band} aria-hidden="true">{brand}</span>
      <Menu
        className={c.menu}
        items={items}
        onSelect={(id) => {
          onSelect?.(id);
          onClose?.();
        }}
      />
    </div>
  );
});
