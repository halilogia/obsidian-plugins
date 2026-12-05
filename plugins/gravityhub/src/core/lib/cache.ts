interface Entry<T> {
  expires: number;
  value: T;
  pending?: Promise<T>;
}

const MAX_CACHE_ENTRIES = 2000;
const PRUNE_THRESHOLD = 500;
const store = new Map<string, Entry<unknown>>();

function pruneExpired(now: number): void {
  for (const [key, entry] of store) {
    if (!entry.pending && entry.expires <= now) store.delete(key);
  }
  while (store.size > MAX_CACHE_ENTRIES) {
    const oldest = store.keys().next().value;
    if (oldest === undefined) break;
    store.delete(oldest);
  }
}

/** Tiny TTL cache that also collapses concurrent loads for the same key. */
export async function cached<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
  const now = Date.now();
  const hit = store.get(key) as Entry<T> | undefined;

  if (hit && hit.expires > now) {
    if (hit.pending) return hit.pending;
    return hit.value;
  }

  if (hit?.pending) return hit.pending;

  if (store.size > PRUNE_THRESHOLD) pruneExpired(now);

  const pending = load().then(
    (value) => {
      store.set(key, { expires: Date.now() + ttlMs, value });
      return value;
    },
    (error) => {
      store.delete(key);
      throw error;
    },
  );

  store.set(key, { expires: now + ttlMs, value: hit?.value as T, pending });
  return pending;
}

export function invalidate(prefix?: string): void {
  if (!prefix) {
    store.clear();
    return;
  }
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) store.delete(key);
  }
}
