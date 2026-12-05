import { gitSafeStreamLines } from '../lib/exec.js';
import type { RepoRef } from './types.js';

export interface SearchHit {
  path: string;
  line: number;
  text: string;
}

export interface SearchGroup {
  repoId: string;
  repoName: string;
  hits: SearchHit[];
}

const MAX_HITS = 200;

/**
 * Literal (non-regex) search across tracked files with `git grep`.
 * When a branch is given the tree of that branch is searched, otherwise the working tree.
 */
export async function searchRepo(
  ref: RepoRef,
  query: string,
  branch?: string,
  limit = MAX_HITS,
): Promise<SearchHit[]> {
  if (!ref.isGit) return [];
  const term = query.trim();
  if (term.length < 2) return [];

  const cap = Math.min(Math.max(limit, 1), MAX_HITS);
  const args = ['grep', '-n', '-I', '--no-color', '--fixed-strings', `--max-count=${cap}`, '-e', term];
  if (branch) args.push(branch);

  const hits: SearchHit[] = [];
  await gitSafeStreamLines(ref.dir, args, (row) => {
    const first = row.indexOf(':');
    const second = row.indexOf(':', first + 1);
    if (first < 0 || second < 0) return true;

    const filePath = row.slice(0, first);
    const line = Number(row.slice(first + 1, second));
    if (!Number.isFinite(line)) return true;

    hits.push({ path: filePath, line, text: row.slice(second + 1).slice(0, 400) });
    return hits.length < cap;
  });

  return hits;
}
