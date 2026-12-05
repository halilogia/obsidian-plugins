import type { RepoSummary } from './types.js';

export interface RepoList {
  repos: RepoSummary[];
  groups: { name: string; count: number }[];
  totals: {
    repos: number;
    gitRepos: number;
    dirty: number;
    archived: number;
    files: number;
    commits: number;
    pushes: number;
    unpushed: number;
  };
}

/**
 * Group chips are derived from the repositories themselves, not from an assumed
 * folder layout: the first folder segment becomes the category and only categories
 * with 2+ repositories are returned.
 */
export function buildRepoList(repos: RepoSummary[]): RepoList {
  const counts = new Map<string, number>();
  for (const repo of repos) {
    if (!repo.group) continue;
    counts.set(repo.group, (counts.get(repo.group) ?? 0) + 1);
  }

  return {
    repos,
    groups: [...counts.entries()]
      .filter(([, count]) => count >= 2)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => a.name.localeCompare(b.name)),
    totals: {
      repos: repos.length,
      gitRepos: repos.filter((repo) => repo.isGit).length,
      dirty: repos.filter((repo) => repo.dirty).length,
      archived: repos.filter((repo) => repo.archived).length,
      files: repos.reduce((sum, repo) => sum + repo.fileCount, 0),
      commits: repos.reduce((sum, repo) => sum + repo.commitCount, 0),
      pushes: repos.reduce((sum, repo) => sum + repo.pushCount, 0),
      unpushed: repos.reduce((sum, repo) => sum + repo.ahead, 0),
    },
  };
}
