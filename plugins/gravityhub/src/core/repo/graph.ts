import { gitSafe } from '../lib/exec.js';
import type { RepoRef } from './types.js';

export interface GraphCommit {
  sha: string;
  shortSha: string;
  parents: string[];
  author: string;
  date: string;
  subject: string;
}

/** Commit history with parent links, newest first (input for the commit graph). */
export async function commitGraph(ref: RepoRef, limit = 80, branch?: string): Promise<GraphCommit[]> {
  if (!ref.isGit) return [];
  const revision = branch || 'HEAD';
  const safeLimit = Math.min(Math.max(limit, 1), 300);

  const out = await gitSafe(ref.dir, [
    'log',
    revision,
    `-n${safeLimit}`,
    '--pretty=format:%H%x1f%h%x1f%P%x1f%an%x1f%aI%x1f%s%x1e',
  ]);

  if (!out) return [];

  return out
    .split('\u001e')
    .map((row) => row.trim())
    .filter(Boolean)
    .map((row) => {
      const [sha, shortSha, parents, author, date, subject] = row.split('\u001f');
      return {
        sha,
        shortSha,
        parents: (parents ?? '').split(' ').filter(Boolean),
        author,
        date,
        subject: subject ?? '',
      };
    });
}
