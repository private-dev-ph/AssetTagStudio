import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { NAVIGATION, type ToolGroup } from './workspace';

const revealDistance = 24;

export function FloatingToolDock({ group, children }: { group: ToolGroup; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const dock = useRef<HTMLDivElement>(null);
  const tab = useRef<HTMLButtonElement>(null);
  const dot = useRef<SVGCircleElement>(null);
  const focusGroupOnOpen = useRef(false);
  const focusTabOnClose = useRef(false);
  const index = NAVIGATION.findIndex(item => item.group === group);
  const lastIndex = useRef(index);

  useLayoutEffect(() => {
    const distance = Math.abs(index - lastIndex.current);
    lastIndex.current = index;
    if (!open || !distance || !dot.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // The crest travels with CSS. Only the teal dot stretches, more on longer jumps.
    const animation = dot.current.animate([
      { transform: 'scale(1)' },
      { transform: `scale(${1.18 + distance * .1}, .77)`, offset: .35 },
      { transform: 'scale(.94, 1.04)', offset: .77 },
      { transform: 'scale(1)' },
    ], { duration: 460, easing: 'ease-in-out' });
    return () => animation.cancel();
  }, [index, open]);

  useLayoutEffect(() => {
    if (open && focusGroupOnOpen.current) {
      focusGroupOnOpen.current = false;
      dock.current?.querySelector<HTMLElement>('.group-dock a[aria-current]')?.focus({ preventScroll: true });
    } else if (!open && focusTabOnClose.current) {
      focusTabOnClose.current = false;
      tab.current?.focus({ preventScroll: true });
    }
  }, [open]);

  useEffect(() => {
    if (!open) {
      // Ignore rubber-band overscroll at either end of the document.
      const scrollPosition = () => Math.max(0, Math.min(window.scrollY,
        document.documentElement.scrollHeight - document.documentElement.clientHeight));
      let start = scrollPosition();
      const revealOnScroll = () => {
        const current = scrollPosition();
        start = Math.min(start, current);
        if (current - start >= revealDistance) setOpen(true);
      };
      window.addEventListener('scroll', revealOnScroll, { passive: true });
      return () => window.removeEventListener('scroll', revealOnScroll);
    }

    const dismiss = () => {
      if (dock.current?.contains(document.activeElement)) focusTabOnClose.current = true;
      setOpen(false);
    };
    const outsideClick = (event: MouseEvent) => {
      if (event.target instanceof Node && !dock.current?.contains(event.target)) dismiss();
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) dismiss();
    };
    document.addEventListener('click', outsideClick, true);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('click', outsideClick, true);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  const revealDock = () => {
    focusGroupOnOpen.current = true;
    setOpen(true);
  };

  return <div className="floating-tool-dock" data-open={open} ref={dock}>
    <button type="button" className="dock-tab" ref={tab} aria-controls={panelId}
      aria-expanded={open} aria-label="Show tool dock" hidden={open} onClick={revealDock}>
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor"
        strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        <path d="m3.5 10 4.5-4.5 4.5 4.5" />
      </svg>
    </button>
    <nav id={panelId} className="group-dock" aria-label="Tool groups" data-active={group} inert={!open}>
      <svg className="dock-indicator" viewBox="0 0 96 72" aria-hidden="true" focusable="false">
        <path className="dock-crest" d="M0 24C20 24 25 4 48 4S76 24 96 24V26H0Z" />
        <circle className="dock-dot" cx="48" cy="34" r="22" ref={dot} />
      </svg>
      {children}
    </nav>
  </div>;
}
