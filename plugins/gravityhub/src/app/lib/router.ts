export type RepoTab = 'code' | 'commits' | 'issues' | 'tags' | 'compare' | 'graph' | 'search';

const REPO_TABS: RepoTab[] = ['code', 'commits', 'issues', 'tags', 'compare', 'graph', 'search'];

const parseTab = (value: string | null): RepoTab =>
  REPO_TABS.includes(value as RepoTab) ? (value as RepoTab) : 'code';

export type Route =
  | { kind: 'home' }
  | { kind: 'user' }
  | { kind: 'searchAll'; query: string }
  | { kind: 'repo'; id: string; ref: string | null; tab: RepoTab }
  | { kind: 'tree'; id: string; path: string; ref: string | null }
  | { kind: 'blob'; id: string; path: string; ref: string | null; line: number | null }
  | { kind: 'commit'; id: string; sha: string; ref: string | null; file: string | null; line: number | null }
  | { kind: 'unknown' };

const decode = (value: string): string => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

export function parseHash(hash: string): Route {
  const raw = hash.replace(/^#/, '');
  const [pathPart, queryPart] = raw.split('?');
  const params = new URLSearchParams(queryPart ?? '');
  const ref = params.get('ref') || null;
  const segments = (pathPart ?? '').split('/').filter(Boolean);

  if (segments.length === 0 && !ref) return { kind: 'home' };
  if (segments[0] === 'user') return { kind: 'user' };
  if (segments[0] === 'search-all') return { kind: 'searchAll', query: params.get('q') ?? '' };

  if (segments[0] === 'repo' && segments[1]) {
    const id = decode(segments[1]);
    if (segments[2] === 'tree' && segments[3]) return { kind: 'tree', id, path: decode(segments[3]), ref };
    if (segments[2] === 'blob' && segments[3]) {
      const lineRaw = Number(params.get('line'));
      return {
        kind: 'blob',
        id,
        path: decode(segments[3]),
        ref,
        line: Number.isFinite(lineRaw) && lineRaw > 0 ? lineRaw : null,
      };
    }
    if (segments[2] === 'commit' && segments[3]) {
      const lineRaw = Number(params.get('line'));
      return {
        kind: 'commit',
        id,
        sha: decode(segments[3]),
        ref,
        file: params.get('file') ? decode(params.get('file') ?? '') : null,
        line: Number.isFinite(lineRaw) && lineRaw > 0 ? lineRaw : null,
      };
    }
    return { kind: 'repo', id, ref, tab: parseTab(params.get('tab')) };
  }

  return { kind: 'unknown' };
}

/** Appends the branch selector state to a route path. */
const withRef = (path: string, ref?: string | null): string =>
  ref ? `${path}?ref=${encodeURIComponent(ref)}` : path;

export const repoPath = (id: string, ref?: string | null, tab?: RepoTab | null): string => {
  const base = withRef(`/repo/${encodeURIComponent(id)}`, ref);
  if (!tab || tab === 'code') return base;
  return `${base}${base.includes('?') ? '&' : '?'}tab=${tab}`;
};
export const userPath = (): string => '/user';
export const treePath = (id: string, path: string, ref?: string | null): string =>
  withRef(`/repo/${encodeURIComponent(id)}/tree/${encodeURIComponent(path)}`, ref);
export const blobPath = (id: string, path: string, ref?: string | null, line?: number | null): string => {
  const base = withRef(`/repo/${encodeURIComponent(id)}/blob/${encodeURIComponent(path)}`, ref);
  if (!line) return base;
  return `${base}${base.includes('?') ? '&' : '?'}line=${line}`;
};
export const searchAllPath = (query: string): string => `/search-all?q=${encodeURIComponent(query)}`;
export const commitPath = (id: string, sha: string, ref?: string | null, file?: string | null, line?: number | null): string => {
  const base = withRef(`/repo/${encodeURIComponent(id)}/commit/${encodeURIComponent(sha)}`, ref);
  const params: string[] = [];
  if (file) params.push(`file=${encodeURIComponent(file)}`);
  if (line) params.push(`line=${line}`);
  if (params.length === 0) return base;
  return `${base}${base.includes('?') ? '&' : '?'}${params.join('&')}`;
};

/** Anchor href for a route. Hosts intercept clicks, so the hash form is only a fallback. */
export const hrefFor = (path: string): string => `#${path}`;
