import { parseHash, type Route } from './app/lib/router';
import type { RouterPort } from './app/lib/ports';

/** Route state that never touches window.location — the Obsidian window is not ours to rewrite. */
export function createMemoryRouter(initialPath = '/'): RouterPort {
  let route: Route = parseHash(initialPath);
  const listeners = new Set<() => void>();

  return {
    getRoute: () => route,

    navigate: (path) => {
      const clean = path.replace(/^#/, '');
      route = parseHash(clean);
      for (const listener of listeners) listener();
    },

    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
