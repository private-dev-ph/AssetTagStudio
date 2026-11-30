import { useEffect, useId, useLayoutEffect, useRef, useState, type FocusEvent as ReactFocusEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { Dataset } from '../types';
import { FavoriteButton } from './favorites';
import './hints.css';

function HelpIcon() {
  return <svg aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
    <circle cx="12" cy="12" r="9" /><path d="M9.5 9a2.6 2.6 0 0 1 5 .8c0 1.9-2.5 2.1-2.5 4M12 16.8h.01" />
  </svg>;
}

function useHintDisclosure() {
  const [open, setOpen] = useState(false);
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const pinned = useRef(false);
  const hovered = useRef(false);
  const focused = useRef(false);
  const dismissed = useRef(false);
  const pointerTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const buttonId = `${id}-trigger`;

  const syncOpen = () => setOpen(!dismissed.current && (pinned.current || hovered.current || focused.current));
  const continuePointer = () => {
    if (pointerTimer.current) clearTimeout(pointerTimer.current);
    pointerTimer.current = null;
    hovered.current = true;
    syncOpen();
  };
  const preview = (source: 'pointer' | 'focus') => {
    dismissed.current = false;
    if (source === 'pointer') {
      if (pointerTimer.current) clearTimeout(pointerTimer.current);
      pointerTimer.current = null;
      hovered.current = true;
    }
    else focused.current = true;
    syncOpen();
  };
  const leave = (source: 'pointer' | 'focus') => {
    if (source === 'pointer') {
      if (pointerTimer.current) clearTimeout(pointerTimer.current);
      pointerTimer.current = setTimeout(() => {
        hovered.current = false;
        pointerTimer.current = null;
        const selection = document.getSelection();
        const selectionIsInPanel = selection && !selection.isCollapsed && (
          (selection.anchorNode !== null && panel.current?.contains(selection.anchorNode)) ||
          (selection.focusNode !== null && panel.current?.contains(selection.focusNode))
        );
        if (!dismissed.current && selectionIsInPanel && open) {
          pinned.current = true;
          return;
        }
        syncOpen();
      }, 260);
      return;
    }
    focused.current = false;
    syncOpen();
  };
  const focusEnter = () => {
    dismissed.current = false;
    focused.current = true;
    syncOpen();
  };
  const focusLeave = (event: ReactFocusEvent<HTMLElement>) => {
    const next = event.relatedTarget as Node | null;
    if (next && (button.current?.contains(next) || panel.current?.contains(next))) return;
    focused.current = false;
    syncOpen();
  };
  const togglePin = () => {
    if (pinned.current) {
      pinned.current = false;
      dismissed.current = true;
      setOpen(false);
      return;
    }
    pinned.current = true;
    dismissed.current = false;
    setOpen(true);
  };
  const dismiss = () => {
    if (pointerTimer.current) clearTimeout(pointerTimer.current);
    pointerTimer.current = null;
    pinned.current = false;
    hovered.current = false;
    focused.current = false;
    dismissed.current = true;
    setOpen(false);
  };

  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const trigger = button.current;
      const popup = panel.current;
      if (!trigger || !popup) return;
      const anchor = trigger.getBoundingClientRect();
      const viewport = document.documentElement;
      const anchorVisible = anchor.bottom > 0 && anchor.top < viewport.clientHeight && anchor.right > 0 && anchor.left < viewport.clientWidth;
      if (!anchorVisible && pinned.current) {
        dismiss();
        return;
      }
      const gutter = 12;
      const gap = 8;
      const preferredWidth = Math.min(360, Math.max(0, viewport.clientWidth - 2 * gutter));
      const rightRoom = viewport.clientWidth - gutter - anchor.right - gap;
      const leftRoom = anchor.left - gap - gutter;
      const placeRight = rightRoom >= preferredWidth || rightRoom >= leftRoom;
      const sideRoom = placeRight ? rightRoom : leftRoom;
      // Keep a small side panel usable, but fall back vertically when only a
      // sliver remains. Base the minimum on the rendered copy text size.
      const copy = popup.querySelector<HTMLElement>('.hint-panel-copy');
      const fontSize = Number.parseFloat(getComputedStyle(copy ?? popup).fontSize) || 13;
      const minimumSideWidth = Math.max(80, Math.round(fontSize * 7));
      const beside = sideRoom >= minimumSideWidth;
      const width = beside ? Math.min(preferredWidth, sideRoom) : preferredWidth;
      const above = anchor.top - gutter - gap;
      const below = viewport.clientHeight - anchor.bottom - gutter - gap;
      // Measure after setting the width because narrower text wraps onto more lines.
      popup.style.width = `${width}px`;
      popup.style.maxHeight = beside ? '' : `${Math.max(0, above, below)}px`;
      const height = popup.offsetHeight;
      let left = placeRight ? anchor.right + gap : anchor.left - gap - width;
      let top = anchor.top + (anchor.height - height) / 2;
      if (!beside) {
        left = anchor.left + (anchor.width - width) / 2;
        top = above >= height || above > below ? anchor.top - gap - height : anchor.bottom + gap;
      }
      popup.style.left = `${Math.max(gutter, Math.min(left, viewport.clientWidth - gutter - width))}px`;
      popup.style.top = `${Math.max(gutter, Math.min(top, viewport.clientHeight - gutter - height))}px`;
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(place);
    if (button.current) observer?.observe(button.current);
    if (panel.current) observer?.observe(panel.current);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
      observer?.disconnect();
    };
  }, [open]);

  useEffect(() => {
    return () => {
      if (pointerTimer.current) clearTimeout(pointerTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!button.current?.contains(event.target as Node) && !panel.current?.contains(event.target as Node)) dismiss();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && (open || pinned.current)) {
        const focusWasInPanel = panel.current?.contains(document.activeElement);
        if (focusWasInPanel) button.current?.focus();
        dismiss();
      }
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown, true);
    };
  }, [open]);

  return { open, id, buttonId, button, panel, preview, continuePointer, leave, focusEnter, focusLeave, togglePin, dismiss };
}

type HintState = ReturnType<typeof useHintDisclosure>;

function HintControl({ hint, className, ariaLabel, label }: {
  hint: HintState;
  className: string;
  ariaLabel?: string;
  label?: ReactNode;
}) {
  return <button ref={hint.button} id={hint.buttonId} type="button" className={className} aria-label={ariaLabel} aria-expanded={hint.open} aria-controls={hint.id} aria-describedby={hint.open ? hint.id : undefined} onClick={hint.togglePin}
    onPointerEnter={() => hint.preview('pointer')} onPointerLeave={() => hint.leave('pointer')} onFocus={hint.focusEnter} onBlur={hint.focusLeave}>
    <HelpIcon />{label}
  </button>;
}

function HintPanel({ hint, children }: {
  hint: HintState;
  children: ReactNode;
}) {
  const { id, open, panel: panelRef } = hint;
  return createPortal(<div
    ref={panelRef}
    className={`hint-panel${open ? ' is-open' : ''}`}
    id={id}
    role="region"
    aria-labelledby={`${id}-trigger`}
    aria-hidden={!open}
    inert={!open}
    onPointerEnter={hint.continuePointer}
    onPointerLeave={() => hint.leave('pointer')}
    onFocusCapture={hint.focusEnter}
    onBlurCapture={hint.focusLeave}
  >
    <div className="hint-panel-inner"><div className="hint-panel-copy">{children}</div></div>
  </div>, document.body);
}

export function HelpDetails({ label, children }: { label: string; children: ReactNode }) {
  const hint = useHintDisclosure();
  return <div className="help-details">
    <HintControl hint={hint} className="help-summary" label={label} />
    <HintPanel hint={hint}>{children}</HintPanel>
  </div>;
}

export function PageHeading({ title, children }: { title: string; children: ReactNode }) {
  const hint = useHintDisclosure();
  return <header className="tool-heading">
    <div className="heading-row">
      <h1>{title}</h1>
      <FavoriteButton title={title} />
      <HintControl hint={hint} className="page-help" ariaLabel={`Help for ${title}`} />
    </div>
    <HintPanel hint={hint}>{children}</HintPanel>
  </header>;
}

export function ToolFrame({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return <section className="studio-page" aria-label={title}><PageHeading key={title} title={title}>{description}</PageHeading>{children}</section>;
}
export function NoDataset({ onImport }: { onImport: () => void }) {
  return <div className="tool-card"><h2>Start with a dataset</h2><p>Import a spreadsheet or try sample data in Asset Labels.</p><button className="primary-button" data-tool-navigation onClick={onImport}>Go to Asset Labels</button></div>;
}
export function ColumnSelect({ label, dataset, value, onChange, optional = false, disabled = false }: { label: string; dataset: Dataset; value: string; onChange: (value: string) => void; optional?: boolean; disabled?: boolean }) {
  return <label className="tool-control">{label}<select aria-label={label} value={value} disabled={disabled} onChange={event => onChange(event.target.value)}><option value="">{optional ? 'Not mapped' : 'Choose a column'}</option>{dataset.columns.map(column => <option key={column} value={column}>{column}</option>)}</select></label>;
}
