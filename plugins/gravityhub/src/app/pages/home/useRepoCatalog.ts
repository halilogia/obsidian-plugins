import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { useClient } from '../../lib/ports';
import { onSearch, syncTopBarSearch } from '../../lib/search-bus';
import { sortRepos, type RepoSortKey } from '../../lib/sort';
import { useAsync } from '../../lib/use-async';
import type { RepoListResponse, RepoSummary } from '../../lib/types';

export interface GroupChip {
  name: string;
  count: number;
}

export type RepoScope = 'active' | 'archived' | 'unversioned';

const EMPTY_REPOS: RepoSummary[] = [];

function buildSearchText(repo: RepoSummary): string {
  const langs = repo.languages.map((language) => language.name.toLowerCase()).join('\u0000');
  return `${repo.name.toLowerCase()}\u0000${repo.description.toLowerCase()}\u0000${langs}`;
}

export function useRepoCatalog() {
  const client = useClient();
  const [query, setQueryState] = useState('');
  const [group, setGroup] = useState<string>('');
  const [sort, setSort] = useState<RepoSortKey>('updated');
  const [scope, setScope] = useState<RepoScope>('active');
  const [noRemoteOnly, setNoRemoteOnly] = useState(false);
  const [starredOnly, setStarredOnly] = useState(false);
  const [starred, setStarred] = useState<string[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const state = useAsync<RepoListResponse>(() => client.listRepos(), [client]);
  const starsState = useAsync<string[]>(() => client.stars(), [client]);

  useEffect(() => {
    if (starsState.data) setStarred(starsState.data);
  }, [starsState.data]);

  useEffect(() => onSearch(setQueryState), []);

  const setQuery = useCallback((value: string) => {
    setQueryState(value);
    syncTopBarSearch(value);
  }, []);

  const deferredQuery = useDeferredValue(query);
  const starredSet = useMemo(() => new Set(starred), [starred]);
  const all = state.data?.repos ?? EMPTY_REPOS;

  const searchIndex = useMemo(() => {
    const map = new Map<string, string>();
    for (const repo of all) {
      map.set(repo.id, buildSearchText(repo));
    }
    return map;
  }, [all]);

  /** Compute scope counts and base repos in a single pass over all repositories. */
  const { archivedCount, unversionedCount, scopedRepos } = useMemo(() => {
    let archived = 0;
    let unversioned = 0;
    const scoped: RepoSummary[] = [];
    for (const repo of all) {
      if (repo.archived) {
        archived += 1;
        if (scope === 'archived') scoped.push(repo);
      } else if (!repo.isGit) {
        unversioned += 1;
        if (scope === 'unversioned') scoped.push(repo);
      } else if (scope === 'active') {
        scoped.push(repo);
      }
    }
    return { archivedCount: archived, unversionedCount: unversioned, scopedRepos: scoped };
  }, [all, scope]);

  const starredCount = useMemo(() => {
    let count = 0;
    for (const repo of scopedRepos) {
      if (starredSet.has(repo.id)) count += 1;
    }
    return count;
  }, [scopedRepos, starredSet]);

  const { noRemoteCount, chips, stats } = useMemo(() => {
    let noRemote = 0;
    let git = 0;
    let commits = 0;
    let files = 0;
    let pushes = 0;
    const groupCounts = new Map<string, number>();

    for (const repo of scopedRepos) {
      if (repo.isGit) {
        git += 1;
        if (!repo.remote) noRemote += 1;
      }
      commits += repo.commitCount;
      files += repo.fileCount;
      pushes += repo.pushCount;
      if (repo.group) {
        groupCounts.set(repo.group, (groupCounts.get(repo.group) ?? 0) + 1);
      }
    }

    const chipList: GroupChip[] = [...groupCounts.entries()]
      .filter(([, count]) => count >= 2)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => a.name.localeCompare(b.name));

    return {
      noRemoteCount: noRemote,
      chips: chipList,
      stats: {
        repos: scopedRepos.length,
        git,
        commits,
        files,
        pushes,
      },
    };
  }, [scopedRepos]);

  const visible = useMemo(() => {
    if (!noRemoteOnly && !starredOnly) return scopedRepos;
    return scopedRepos.filter((repo) => {
      if (noRemoteOnly && (!repo.isGit || repo.remote)) return false;
      if (starredOnly && !starredSet.has(repo.id)) return false;
      return true;
    });
  }, [scopedRepos, noRemoteOnly, starredOnly, starredSet]);

  /** Reset group if it no longer exists in the active scope. */
  useEffect(() => {
    if (group && !chips.some((chip) => chip.name === group)) {
      setGroup('');
    }
  }, [chips, group]);

  /** Disable noRemoteOnly when switching to unversioned scope where no repo has Git. */
  useEffect(() => {
    if (scope === 'unversioned' && noRemoteOnly) {
      setNoRemoteOnly(false);
    }
  }, [scope, noRemoteOnly]);

  const repos = useMemo(() => {
    const term = deferredQuery.trim().toLowerCase();
    if (!group && !term) return sortRepos(visible, sort);
    const filtered = visible.filter((repo) => {
      if (group && repo.group !== group) return false;
      if (!term) return true;
      return (searchIndex.get(repo.id) ?? '').includes(term);
    });

    return sortRepos(filtered, sort);
  }, [visible, deferredQuery, group, sort, searchIndex]);

  const hasActiveFilters =
    query.trim().length > 0 || group !== '' || scope !== 'active' || noRemoteOnly || starredOnly;

  const toggleScope = useCallback((target: Exclude<RepoScope, 'active'>): void => {
    setScope((current) => (current === target ? 'active' : target));
  }, []);

  const clearFilters = useCallback((): void => {
    setQuery('');
    setGroup('');
    setScope('active');
    setNoRemoteOnly(false);
    setStarredOnly(false);
  }, [setQuery]);

  const handleStarredChange = useCallback((id: string, value: boolean): void => {
    setStarred((current) =>
      value ? [...current.filter((item) => item !== id), id] : current.filter((item) => item !== id),
    );
  }, []);

  const reload = state.reload;
  const refresh = useCallback(async (): Promise<void> => {
    setRefreshing(true);
    try {
      await client.refresh();
      reload();
    } finally {
      setRefreshing(false);
    }
  }, [client, reload]);

  return {
    state,
    starsError: starsState.error,
    all,
    scopedRepos,
    visible,
    repos,
    chips,
    stats,
    starredSet,
    starredCount,
    archivedCount,
    unversionedCount,
    noRemoteCount,
    query,
    setQuery,
    group,
    setGroup,
    sort,
    setSort,
    scope,
    toggleScope,
    noRemoteOnly,
    setNoRemoteOnly,
    starredOnly,
    setStarredOnly,
    hasActiveFilters,
    clearFilters,
    refreshing,
    handleStarredChange,
    refresh,
  };
}
