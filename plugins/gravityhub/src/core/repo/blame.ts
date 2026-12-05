import { gitSafe } from '../lib/exec.js';
import type { RepoRef } from './types.js';

export interface BlameLine {
  line: number;
  sha: string;
  shortSha: string;
  author: string;
  date: string;
  content: string;
}

/** `git blame --line-porcelain` parser: one entry per source line, oldest-free (no ranges). */
export async function blameFile(
  ref: RepoRef,
  relPath: string,
  branch?: string,
): Promise<BlameLine[]> {
  if (!ref.isGit || !relPath) return [];

  const revision = branch || 'HEAD';
  const out = await gitSafe(ref.dir, ['blame', '--line-porcelain', revision, '--', relPath], {
    maxBuffer: 32 * 1024 * 1024,
  });
  if (!out) return [];

  const lines: BlameLine[] = [];
  let sha = '';
  let author = '';
  let date = '';
  let lineNumber = 0;

  for (const row of out.split('\n')) {
    if (/^[0-9a-f]{7,40} \d+ \d+/.test(row)) {
      const parts = row.split(' ');
      sha = parts[0] ?? '';
      lineNumber = Number(parts[2]) || 0;
      continue;
    }
    if (row.startsWith('author ')) {
      author = row.slice(7).trim();
      continue;
    }
    if (row.startsWith('author-time ')) {
      const seconds = Number(row.slice(12).trim());
      date = Number.isFinite(seconds) ? new Date(seconds * 1000).toISOString() : '';
      continue;
    }
    if (row.startsWith('\t')) {
      lines.push({
        line: lineNumber,
        sha,
        shortSha: sha.slice(0, 7),
        author,
        date,
        content: row.slice(1),
      });
    }
  }

  return lines;
}
