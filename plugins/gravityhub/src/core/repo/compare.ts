import { git, gitSafe } from '../lib/exec.js';
import type { CommitSummary, RepoRef } from './types.js';

export interface CompareFile {
  path: string;
  additions: number;
  deletions: number;
  patch: string;
  binary: boolean;
}

export interface CompareResult {
  base: string;
  head: string;
  commits: CommitSummary[];
  files: CompareFile[];
  additions: number;
  deletions: number;
}

const MAX_PATCH = 400_000;
const MAX_FILE_PATCH = 40_000;

function splitPatch(patch: string): Map<string, string> {
  const files = new Map<string, string>();
  for (const block of patch.split(/^diff --git /m).slice(1)) {
    const header = block.split('\n', 1)[0] ?? '';
    const match = /^a\/(.+?) b\/(.+)$/.exec(header.trim());
    const filePath = (match?.[2] ?? '').trim().replace(/\\(.)/g, '$1');
    if (!filePath) continue;
    files.set(filePath, `diff --git ${block}`);
  }
  return files;
}

/** Read-only comparison between two refs: commit list plus per-file patch. */
export async function compareRefs(ref: RepoRef, base: string, head: string): Promise<CompareResult> {
  if (!ref.isGit) throw new Error('not a git repository');
  const from = base.trim() || 'HEAD';
  const to = head.trim() || 'HEAD';

  const [log, numstat, patch] = await Promise.all([
    gitSafe(ref.dir, ['log', `${from}..${to}`, '-n50', '--pretty=format:%H%x1f%h%x1f%an%x1f%aI%x1f%s%x1e']),
    gitSafe(ref.dir, ['diff', '--numstat', from, to]),
    gitSafe(ref.dir, ['diff', '--no-color', from, to], { maxBuffer: 32 * 1024 * 1024 }),
  ]);

  const commits = (log ?? '')
    .split('\u001e')
    .map((row) => row.trim())
    .filter(Boolean)
    .map((row) => {
      const [sha, shortSha, author, date, subject] = row.split('\u001f');
      return { sha, shortSha, author, date, subject };
    });

  const counts = new Map<string, { additions: number; deletions: number; binary: boolean }>();
  for (const line of (numstat ?? '').split('\n')) {
    if (!line.trim()) continue;
    const [added, removed, ...rest] = line.split('\t');
    const filePath = rest.join('\t').trim();
    if (!filePath) continue;
    counts.set(filePath, {
      additions: Number(added) || 0,
      deletions: Number(removed) || 0,
      binary: added === '-' || removed === '-',
    });
  }

  const patches = splitPatch((patch ?? '').slice(0, MAX_PATCH));
  const files: CompareFile[] = [...new Set([...counts.keys(), ...patches.keys()])]
    .sort()
    .map((filePath) => {
      const stat = counts.get(filePath) ?? { additions: 0, deletions: 0, binary: false };
      const raw = patches.get(filePath) ?? '';
      return {
        path: filePath,
        additions: stat.additions,
        deletions: stat.deletions,
        binary: stat.binary || !raw,
        patch: raw.slice(0, MAX_FILE_PATCH),
      };
    });

  return {
    base: from,
    head: to,
    commits,
    files,
    additions: files.reduce((sum, file) => sum + file.additions, 0),
    deletions: files.reduce((sum, file) => sum + file.deletions, 0),
  };
}

/** Short SHA of a ref, used to validate branch names before compare. */
export async function resolveRef(ref: RepoRef, name: string): Promise<string | null> {
  const out = await gitSafe(ref.dir, ['rev-parse', '--verify', '--quiet', `${name}^{commit}`]);
  return out?.trim() || null;
}

export async function diffBetweenRefs(ref: RepoRef, base: string, head: string): Promise<string> {
  return git(ref.dir, ['log', '--oneline', `${base}..${head}`]);
}
