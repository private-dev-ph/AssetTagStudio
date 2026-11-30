import { useState, type MouseEvent, type ReactNode } from 'react';
import type { StudioView } from './contracts';
import { NAVIGATION, type ToolGroup } from './workspace';
import { ToolIcon } from './ToolIcon';

const groupIcons: Record<ToolGroup, ReactNode> = {
  Create: <><path d="M3 5h10l7 7-8 8-9-9z" /><circle cx="7.5" cy="9" r="1" /><path d="M16.5 3.5h5m-2.5-2.5v5" /></>,
  Data: <><ellipse cx="12" cy="5.5" rx="8" ry="3" /><path d="M4 5.5v12c0 4 16 4 16 0v-12M4 11.5c0 4 16 4 16 0" /></>,
  Design: <><path d="m12 3 9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5" /></>,
  Tools: <><rect x="2.5" y="8" width="19" height="12" rx="2" /><path d="M8 8V5.5A1.5 1.5 0 0 1 9.5 4h5A1.5 1.5 0 0 1 16 5.5V8M3 13h18M10 13v2h4v-2" /></>,
};

function revealToolStrip(event: MouseEvent<HTMLAnchorElement>) {
  if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey
    && window.matchMedia('(max-width: 1099px)').matches) {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
}

export function ToolNavigation({ view }: { view: StudioView }) {
  const active = NAVIGATION.find(group => group.items.some(item => item.view === view))!;
  const [recent, setRecent] = useState<Partial<Record<ToolGroup, StudioView>>>({});
  if (recent[active.group] !== view) setRecent({ ...recent, [active.group]: view });

  return <div className="tool-nav">
    <nav className="group-dock" aria-label="Tool groups" data-active={active.group}>
      {NAVIGATION.map(({ group, items }) => <a key={group} href={`#/${recent[group] ?? items[0].view}`}
        aria-current={group === active.group ? 'true' : undefined} onClick={revealToolStrip}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{groupIcons[group]}</svg>
        <span>{group}</span>
      </a>)}
    </nav>
    <nav className="tool-directory" aria-label="Studio tools">
      {NAVIGATION.map(group => <div className="tool-nav-group" key={group.group} data-current={group === active}>
        <p>{group.group}</p>
        {group.items.map(item => <a key={item.view} href={`#/${item.view}`} aria-current={view === item.view ? 'page' : undefined} onClick={revealToolStrip}>
          <ToolIcon view={item.view} /><span>{item.title}</span>
        </a>)}
      </div>)}
    </nav>
  </div>;
}
