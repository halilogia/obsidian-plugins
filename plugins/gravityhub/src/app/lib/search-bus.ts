const EVENT = 'gravityhub:search';
const SYNC_EVENT = 'gravityhub:search-sync';

export function emitSearch(term: string): void {
  window.dispatchEvent(new CustomEvent<string>(EVENT, { detail: term }));
}

export function onSearch(handler: (term: string) => void): () => void {
  const listener = (event: Event): void => handler((event as CustomEvent<string>).detail ?? '');
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}

export function syncTopBarSearch(term: string): void {
  window.dispatchEvent(new CustomEvent<string>(SYNC_EVENT, { detail: term }));
}

export function onTopBarSearchSync(handler: (term: string) => void): () => void {
  const listener = (event: Event): void => handler((event as CustomEvent<string>).detail ?? '');
  window.addEventListener(SYNC_EVENT, listener);
  return () => window.removeEventListener(SYNC_EVENT, listener);
}
