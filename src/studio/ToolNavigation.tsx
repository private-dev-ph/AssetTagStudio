import { useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import type { StudioView } from './contracts';
import { favoriteHref, NAVIGATION, type ToolGroup } from './workspace';
import { ToolIcon } from './ToolIcon';
import { FloatingToolDock } from './FloatingToolDock';

const itemByView = new Map(NAVIGATION.flatMap(group => group.items).map(item => [item.view, item]));
const dockQuery = '(max-width: 1099px)';
const usesToolDock = () => window.matchMedia(dockQuery).matches;

function subscribeToDockWidth(notify: () => void) {
  const media = window.matchMedia(dockQuery);
  media.addEventListener('change', notify);
  return () => media.removeEventListener('change', notify);
}

const groupIcons: Record<ToolGroup, ReactNode> = {
  Favorites: <><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z" /></>,
  Create: <><path d="M3 5h10l7 7-8 8-9-9z" /><circle cx="7.5" cy="9" r="1" /><path d="M16.5 3.5h5m-2.5-2.5v5" /></>,
  Data: <><ellipse cx="12" cy="5.5" rx="8" ry="3" /><path d="M4 5.5v12c0 4 16 4 16 0v-12M4 11.5c0 4 16 4 16 0" /></>,
  Design: <><path d="m12 3 9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5" /></>,
  Tools: <><rect x="2.5" y="8" width="19" height="12" rx="2" /><path d="M8 8V5.5A1.5 1.5 0 0 1 9.5 4h5A1.5 1.5 0 0 1 16 5.5V8M3 13h18M10 13v2h4v-2" /></>,
};

function revealToolStrip(event: MouseEvent<HTMLAnchorElement>) {
  if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey
    && usesToolDock()) {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
}

export function ToolNavigation({ view, favorites, inFavorites }: { view: StudioView; favorites: readonly StudioView[]; inFavorites: boolean }) {
  const activeGroup = inFavorites ? 'Favorites' : NAVIGATION.find(group => group.items.some(item => item.view === view))!.group;
  const shortcuts = favorites.slice(0, 3);
  const narrow = useSyncExternalStore(subscribeToDockWidth, usesToolDock);
  const [recent, setRecent] = useState<Partial<Record<ToolGroup, StudioView>>>({});
  if (activeGroup !== 'Favorites' && recent[activeGroup] !== view) setRecent({ ...recent, [activeGroup]: view });

  const directoryRef = useRef<HTMLElement>(null);
  const [sidebarMarker, setSidebarMarker] = useState({ top: 0, height: 0 });
  useLayoutEffect(() => {
    const directory = directoryRef.current;
    const currentLink = directory?.querySelector<HTMLElement>("a[aria-current='page']");
    if (!directory) return;
    if (!currentLink) {
      setSidebarMarker({ top: 0, height: 0 });
      return;
    }

    const update = () => {
      const directoryRect = directory.getBoundingClientRect();
      const linkRect = currentLink.getBoundingClientRect();
      setSidebarMarker({ top: linkRect.top - directoryRect.top + directory.scrollTop, height: linkRect.height });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(directory);
    observer.observe(currentLink);
    window.addEventListener('resize', update);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [view, favorites.length, inFavorites]);

  const directoryStyle = {
    '--sidebar-marker-top': `${sidebarMarker.top}px`,
    '--sidebar-marker-height': `${sidebarMarker.height}px`,
  } as CSSProperties;

  return <div className="tool-nav">
    {narrow && <FloatingToolDock group={activeGroup}>
      {NAVIGATION.map(({ group, items }) => {
        const target = group === 'Favorites' ? 'favorites' : recent[group] ?? items[0].view;
        return <a key={group} href={`#/${target}`}
          aria-current={group === activeGroup ? 'true' : undefined} onClick={revealToolStrip}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{groupIcons[group]}</svg>
          <span>{group}</span>
        </a>;
      })}
    </FloatingToolDock>}
    {favorites.length > 0 && <nav className="favorite-shortcuts" aria-label="Favorite shortcuts">
      <a className="favorite-shortcuts-all" href="#/favorites" aria-current={view === 'favorites' ? 'page' : inFavorites && !shortcuts.includes(view) ? 'location' : undefined} onClick={revealToolStrip}><ToolIcon view="favorites" /><span>Favorites</span></a>
      {shortcuts.map(favorite => {
        const item = itemByView.get(favorite);
        return item && <a key={favorite} href={favoriteHref(favorite)} aria-current={inFavorites && view === favorite ? 'page' : undefined} onClick={revealToolStrip}>
          <ToolIcon view={favorite} /><span>{item.title}</span>
        </a>;
      })}
    </nav>}
    <nav className="tool-directory" aria-label="Studio tools" ref={directoryRef} style={directoryStyle}>
      {NAVIGATION.filter(group => !(favorites.length > 0 && group.group === 'Favorites')).map(group => <div className={`tool-nav-group${group.group === 'Favorites' ? ' tool-nav-favorites' : ''}`}
        key={group.group} data-current={group.group === activeGroup}
        style={{
          '--tool-count': group.items.length,
          '--tool-offset': `${Math.max(0, group.items.findIndex(item => item.view === view) * 100)}%`,
        } as CSSProperties}>
        <p>{group.group}</p>
        {group.items.map(item => <a key={item.view} href={`#/${item.view}`} aria-current={!inFavorites && view === item.view ? 'page' : undefined} onClick={revealToolStrip}>
          <ToolIcon view={item.view} /><span>{item.title}</span>
        </a>)}
      </div>)}
    </nav>
  </div>;
}
