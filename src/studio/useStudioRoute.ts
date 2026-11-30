import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { viewFromHash } from './workspace';

export function useStudioRoute() {
  const [view, setView] = useState(() => viewFromHash(window.location.hash));
  useEffect(() => {
    let target = viewFromHash(window.location.hash);
    let transition: ViewTransition | undefined;
    function changed() {
      const next = viewFromHash(window.location.hash);
      if (target === next) return;
      target = next;
      transition?.skipTransition();
      if (typeof document.startViewTransition !== 'function' || document.hidden || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        setView(next);
        return;
      }
      // Snapshot only the workspace. Navigation stays interactive while the old and new tools fade.
      const current = document.startViewTransition(() => {
        if (target === next) flushSync(() => setView(next));
      });
      transition = current;
      void current.ready.catch(() => { /* Superseded or unsupported snapshots fall back to the live page. */ });
      void current.finished.then(() => { if (transition === current) transition = undefined; });
    }
    window.addEventListener('hashchange', changed);
    return () => { window.removeEventListener('hashchange', changed); transition?.skipTransition(); };
  }, []);
  return view;
}
