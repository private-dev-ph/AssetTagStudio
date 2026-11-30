import { useLayoutEffect, useRef } from 'react';
import type { StudioView } from '../contracts';
import { ToolIcon } from '../ToolIcon';
import { PageHeading } from '../ui';
import { NAVIGATION } from '../workspace';

export function FavoritesPage({ favorites, onRemove }: {
  favorites: readonly StudioView[];
  onRemove: (view: StudioView) => void;
}) {
  const list = useRef<HTMLElement>(null);
  const nextFocus = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (nextFocus.current === null || !list.current) return;
    const links = list.current.querySelectorAll<HTMLAnchorElement>('a');
    links[Math.min(nextFocus.current, links.length - 1)]?.focus();
    nextFocus.current = null;
  }, [favorites]);

  return <section className="favorites-page" ref={list}>
    <PageHeading title="Favorites">Use the star beside a tool’s title to add or remove it here.</PageHeading>
    {favorites.length === 0 ? <div className="favorites-empty">
      <span className="favorite-emblem"><ToolIcon view="favorites" /></span>
      <h2>No favorite tools yet</h2>
      <p>Select the star beside any tool’s title to save it here.</p>
      <a href="#/asset-labels">Open Asset labels <span aria-hidden="true">→</span></a>
    </div> : NAVIGATION.map(({ group, items }) => {
      const saved = items.filter(item => favorites.includes(item.view));
      if (!saved.length) return null;
      return <section className="favorite-group" key={group} aria-label={group}>
        <h2>{group}</h2>
        <ul>{saved.map(({ view, title }) => <li key={view}>
          <a href={`#/${view}`}><ToolIcon view={view} /><span>{title}</span></a>
          <button className="favorite-button" type="button" aria-label={`Remove ${title} from Favorites`} title="Remove from Favorites"
            onClick={event => {
              if (event.detail === 0) nextFocus.current = favorites.indexOf(view);
              onRemove(view);
            }}><ToolIcon view="favorites" /></button>
        </li>)}</ul>
      </section>;
    })}
  </section>;
}
