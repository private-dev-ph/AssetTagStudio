import { useRef, useState } from 'react';
import type { StudioView } from './contracts';
import { NAVIGATION } from './workspace';
import { ToolIcon } from './ToolIcon';

export function ToolNavigation({ view }: { view: StudioView }) {
  const [expanded, setExpanded] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const current = NAVIGATION.flatMap(group => group.items).find(item => item.view === view)!;

  function closePicker() {
    if (!expanded) return;
    setExpanded(false);
    if (toggle.current?.getClientRects().length) toggle.current.focus();
  }

  return <nav className="tool-nav" aria-label="Studio tools" onKeyDown={event => {
    if (event.key === 'Escape') closePicker();
  }}>
    <button ref={toggle} type="button" className="tool-picker" aria-label="Choose a tool" aria-expanded={expanded} aria-controls="tool-directory" onClick={() => setExpanded(!expanded)}>
      <ToolIcon view={view} /><strong>{current.title}</strong><span>Tools</span>
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>
    </button>
    <div id="tool-directory" className="tool-directory" data-expanded={expanded}>
      {NAVIGATION.map(group => <div className="tool-nav-group" key={group.group}>
        <p>{group.group}</p>
        {group.items.map(item => <a key={item.view} href={`#/${item.view}`} aria-current={view === item.view ? 'page' : undefined} onClick={closePicker}>
          <ToolIcon view={item.view} /><span>{item.title}</span>
        </a>)}
      </div>)}
    </div>
  </nav>;
}
