import { createContext, useContext, useEffect, useState } from 'react';
import type { StudioView } from './contracts';
import { NAVIGATION } from './workspace';
import { ToolIcon } from './ToolIcon';

const prefix = 'asset-tag-studio.favorite.v1.';
const tools = NAVIGATION.flatMap(group => group.items).map(item => item.view).filter(view => view !== 'favorites');
type Tool = typeof tools[number];

function readFavorites(): StudioView[] {
  try {
    return tools.filter(tool => localStorage.getItem(prefix + tool) === '1');
  } catch {
    return [];
  }
}

function withFavorite(current: StudioView[], tool: Tool, selected: boolean) {
  return tools.filter(item => item === tool ? selected : current.includes(item));
}

export function useFavorites() {
  const [favorites, setFavorites] = useState(readFavorites);
  const [unsaved, setUnsaved] = useState<StudioView[]>([]);

  useEffect(() => {
    function changed(event: StorageEvent) {
      if (event.storageArea !== window.localStorage) return;
      if (event.key === null) {
        setFavorites(readFavorites());
        setUnsaved([]);
        return;
      }
      const tool = tools.find(item => event.key === prefix + item);
      if (tool) {
        // Another tab may have changed this flag again before this event was delivered.
        const selected = event.storageArea.getItem(prefix + tool) === '1';
        setFavorites(current => withFavorite(current, tool, selected));
        setUnsaved(current => current.filter(item => item !== tool));
      }
    }
    window.addEventListener('storage', changed);
    return () => window.removeEventListener('storage', changed);
  }, []);

  function toggle(tool: StudioView) {
    if (tool === 'favorites') return;
    const selected = !favorites.includes(tool);
    setFavorites(current => withFavorite(current, tool, selected));
    try {
      if (selected) localStorage.setItem(prefix + tool, '1');
      else localStorage.removeItem(prefix + tool);
      setUnsaved(current => current.filter(item => item !== tool));
    } catch {
      setUnsaved(current => withFavorite(current, tool, true));
    }
  }
  return { favorites, toggle, sessionOnly: unsaved.length > 0 };
}

export const FavoritesContext = createContext<(ReturnType<typeof useFavorites> & { view: StudioView }) | null>(null);

export function FavoriteButton({ title }: { title: string }) {
  const state = useContext(FavoritesContext);
  if (!state || state.view === 'favorites') return null;
  const selected = state.favorites.includes(state.view);
  return <button className="favorite-button" type="button" aria-label={`Favorite ${title}`}
    title={selected ? 'Remove from Favorites' : 'Add to Favorites'} aria-pressed={selected}
    onClick={() => state.toggle(state.view)}><ToolIcon view="favorites" /></button>;
}
