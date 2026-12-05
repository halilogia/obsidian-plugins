import fs from 'node:fs/promises';
import path from 'node:path';
import { createRepoStore } from './core/store.js';
import type { RepoClient } from './app/lib/ports';
import type {
  CommitSummary,
  RepoDetail,
  RepoListResponse,
  Session,
  TreeEntry,
} from './app/lib/types';

const MIME_BY_EXTENSION: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  bmp: 'image/bmp',
  ico: 'image/x-icon',
  avif: 'image/avif',
};

const MAX_ASSET_BYTES = 4 * 1024 * 1024;
const MAX_DETAIL_CACHE = 32;
const MAX_TREE_CACHE = 128;
const MAX_FILES_CACHE = 32;
const MAX_LAST_COMMITS_SCOPES = 32;

function setBounded<K, V>(map: Map<K, V>, key: K, value: V, limit: number): void {
  if (map.has(key)) map.delete(key);
  map.set(key, value);
  if (map.size > limit) {
    const oldest = map.keys().next().value;
    if (oldest !== undefined) map.delete(oldest);
  }
}

function deleteByPrefix<V>(map: Map<string, V>, prefix: string): void {
  for (const key of map.keys()) {
    if (key.startsWith(prefix)) map.delete(key);
  }
}

function mimeFor(filePath: string): string {
  const extension = filePath.split('.').pop()?.toLowerCase() ?? '';
  return MIME_BY_EXTENSION[extension] ?? 'application/octet-stream';
}

/** Obsidian exposes Node's require in the renderer; keep the Electron probe lazy so loading never fails. */
function electronShell(): { openPath: (target: string) => Promise<string> } | null {
  try {
    const electron = (globalThis as { require?: (id: string) => unknown }).require?.('electron') as
      | { shell?: { openPath: (target: string) => Promise<string> } }
      | undefined;
    return electron?.shell ?? null;
  } catch {
    return null;
  }
}

/** Adapter that lets the React UI run inside Obsidian with direct filesystem/git access. */
export function createRepoClient(
  rootPath: string,
  options: { includeUnversioned?: boolean; archiveFolders?: string[] } = {},
): RepoClient {
  const store = createRepoStore(rootPath, {
    includeUnversioned: options.includeUnversioned === true,
    archiveFolders: options.archiveFolders,
  });

  let sessionCache: Session | null = null;
  let listCache: RepoListResponse | null = null;
  let starsCache: string[] | null = null;
  const detailCache = new Map<string, RepoDetail>();
  const treeCache = new Map<string, { path: string; entries: TreeEntry[] }>();
  const filesCache = new Map<string, string[]>();
  const lastCommitsCache = new Map<string, Record<string, CommitSummary | null>>();
  const inflight = new Map<string, Promise<unknown>>();

  const dedupe = <T>(key: string, load: () => Promise<T>): Promise<T> => {
    const existing = inflight.get(key) as Promise<T> | undefined;
    if (existing) return existing;
    const promise = load().finally(() => {
      inflight.delete(key);
    });
    inflight.set(key, promise);
    return promise;
  };

  const invalidateRepo = (id: string): void => {
    const prefix = `${id}\u0000`;
    deleteByPrefix(detailCache, prefix);
    deleteByPrefix(treeCache, prefix);
    deleteByPrefix(filesCache, prefix);
    deleteByPrefix(lastCommitsCache, prefix);
  };

  const clearAllCaches = (): void => {
    listCache = null;
    starsCache = null;
    detailCache.clear();
    treeCache.clear();
    filesCache.clear();
    lastCommitsCache.clear();
  };

  return {
    session: () => {
      if (sessionCache) return Promise.resolve(sessionCache);
      return dedupe('session', async () => {
        const value = await store.session();
        sessionCache = value;
        return value;
      });
    },
    listRepos: () => {
      if (listCache) return Promise.resolve(listCache);
      return dedupe('listRepos', async () => {
        const value = await store.list();
        listCache = value;
        return value;
      });
    },
    repo: (id, branch) => {
      const key = `${id}\u0000${branch ?? ''}`;
      const cached = detailCache.get(key);
      if (cached) return Promise.resolve(cached);
      return dedupe(`repo:${key}`, async () => {
        const value = await store.detail(id, branch ?? undefined);
        setBounded(detailCache, key, value, MAX_DETAIL_CACHE);
        return value;
      });
    },
    tree: (id, relPath, branch) => {
      const key = `${id}\u0000${branch ?? ''}\u0000${relPath}`;
      const cached = treeCache.get(key);
      if (cached) return Promise.resolve(cached);
      return dedupe(`tree:${key}`, async () => {
        const value = {
          path: relPath,
          entries: await store.tree(id, relPath, branch ?? undefined),
        };
        setBounded(treeCache, key, value, MAX_TREE_CACHE);
        return value;
      });
    },
    blob: (id, relPath, branch) => store.blob(id, relPath, branch ?? undefined),
    commit: (id, sha) => store.commit(id, sha),
    refresh: async () => {
      await store.refresh();
      clearAllCaches();
    },
    files: (id, branch) => {
      const key = `${id}\u0000${branch ?? ''}`;
      const cached = filesCache.get(key);
      if (cached) return Promise.resolve(cached);
      return dedupe(`files:${key}`, async () => {
        const value = await store.files(id, branch ?? undefined);
        setBounded(filesCache, key, value, MAX_FILES_CACHE);
        return value;
      });
    },
    fileCommits: (id, relPath, limit, branch) =>
      store.fileCommits(id, relPath, limit ?? 20, branch ?? undefined),
    lastCommits: async (id, paths, branch) => {
      if (paths.length === 0) return {};
      const scope = `${id}\u0000${branch ?? ''}`;
      const cached = lastCommitsCache.get(scope) ?? {};
      const missing = paths.filter((item) => !(item in cached));

      if (missing.length === 0) {
        const result: Record<string, CommitSummary | null> = {};
        for (const item of paths) result[item] = cached[item] ?? null;
        return result;
      }

      const fresh = await dedupe(
        `lastCommits:${scope}\u0000${missing.join('\u0001')}`,
        () => store.lastCommits(id, missing, branch ?? undefined),
      );
      const merged = { ...(lastCommitsCache.get(scope) ?? {}), ...fresh };
      setBounded(lastCommitsCache, scope, merged, MAX_LAST_COMMITS_SCOPES);

      const result: Record<string, CommitSummary | null> = {};
      for (const item of paths) result[item] = merged[item] ?? null;
      return result;
    },
    push: async (id) => {
      const res = await store.push(id);
      listCache = null;
      invalidateRepo(id);
      return res;
    },
    tags: (id) => store.tags(id),
    createTag: async (id, input) => {
      const res = await store.createTag(id, input);
      invalidateRepo(id);
      return res;
    },
    createRepo: async (input) => {
      const res = await store.createRepo(input);
      listCache = null;
      return res;
    },
    compare: (id, base, head) => store.compare(id, base, head),
    graph: (id, limit, branch) => store.graph(id, limit, branch ?? undefined),
    search: (id, query, branch) => store.search(id, query, branch ?? undefined),
    blame: (id, relPath, branch) => store.blame(id, relPath, branch ?? undefined),
    issues: (id) => store.issues(id),
    createIssue: (id, input) => store.createIssue(id, input),
    setIssueState: (id, number, state) => store.setIssueState(id, number, state),
    addIssueComment: (id, number, body, author) => store.addIssueComment(id, number, body, author),
    merge: async (id, source) => {
      const res = await store.merge(id, source);
      listCache = null;
      invalidateRepo(id);
      return res;
    },
    stars: () => {
      if (starsCache) return Promise.resolve(starsCache);
      return dedupe('stars', async () => {
        const value = await store.stars();
        starsCache = value;
        return value;
      });
    },
    toggleStar: async (id) => {
      const confirmed = await store.toggleStar(id);
      if (starsCache) {
        starsCache = confirmed
          ? starsCache.includes(id)
            ? starsCache
            : [...starsCache, id]
          : starsCache.filter((item) => item !== id);
      }
      return confirmed;
    },
    setDescription: async (id, description) => {
      const res = await store.setDescription(id, description);
      listCache = null;
      deleteByPrefix(detailCache, `${id}\u0000`);
      return res;
    },
    async openFolder(id) {
      const shell = electronShell();
      if (!shell) return;
      const detail = await store.detail(id);
      await shell.openPath(path.normalize(detail.summary.path));
    },
    searchAll: (query) => store.searchAll(query),
    rawUrl: () => '',

    async readAsset(id, relPath) {
      try {
        const { abs } = await store.raw(id, relPath);
        const stat = await fs.stat(abs);
        if (stat.size > MAX_ASSET_BYTES) return null;
        const buffer = await fs.readFile(abs);
        return `data:${mimeFor(abs)};base64,${buffer.toString('base64')}`;
      } catch {
        return null;
      }
    },

    async openExternally(id, relPath) {
      const shell = electronShell();
      if (!shell) return;
      const { abs } = await store.raw(id, relPath);
      await shell.openPath(path.normalize(abs));
    },
  };
}
