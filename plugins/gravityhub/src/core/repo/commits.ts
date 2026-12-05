import { git, gitSafe, gitSafeStreamLines } from '../lib/exec.js';
import { cached } from '../lib/cache.js';
import { badRequest, notFound } from '../errors.js';
import type { CommitDetail, CommitSummary, DiffFile, RepoRef } from './types.js';

const MAX_PATCH_CHARS = 400_000;
const MAX_FILE_PATCH_CHARS = 40_000;

export async function listCommits(ref: RepoRef, limit = 30, skip = 0, version?: string): Promise<CommitSummary[]> {
  if (!ref.isGit) return [];
  const safeLimit = Math.min(Math.max(limit, 1), 200);
  const safeSkip = Math.min(Math.max(skip, 0), 10_000);
  const revision = version ? version : 'HEAD';

  const out = await gitSafe(ref.dir, [
    'log',
    revision,
    `-n${safeLimit}`,
    `--skip=${safeSkip}`,
    '--pretty=format:%H%x1f%h%x1f%an%x1f%aI%x1f%s%x1e',
  ]);

  if (!out) return [];

  return out
    .split('\u001e')
    .map((row) => row.trim())
    .filter(Boolean)
    .map((row) => {
      const [sha, shortSha, author, date, subject] = row.split('\u001f');
      return { sha, shortSha, author, date, subject };
    })
    .filter((commit) => Boolean(commit.sha));
}

function splitPatch(patch: string): Map<string, string> {
  const files = new Map<string, string>();
  const blocks = patch.split(/^diff --git /m).slice(1);

  for (const block of blocks) {
    const header = block.split('\n', 1)[0] ?? '';
    const match = /^a\/(.+?) b\/(.+)$/.exec(header.trim());
    const filePath = decodeQuotedPath(match?.[2] ?? header.trim());
    if (!filePath) continue;
    files.set(filePath, `diff --git ${block}`);
  }

  return files;
}

function decodeQuotedPath(value: string): string {
  const trimmed = value.trim().replace(/^"|"$/g, '');
  return trimmed.replace(/\\(.)/g, '$1');
}

function toSummaries(output: string | null): CommitSummary[] {
  if (!output) return [];
  return output
    .split('\u001e')
    .map((row) => row.trim())
    .filter(Boolean)
    .map((row) => {
      const [sha, shortSha, author, date, subject] = row.split('\u001f');
      return { sha, shortSha, author, date, subject };
    })
    .filter((commit) => Boolean(commit.sha));
}

/** Commit history for a single file (git log --follow). */
export async function fileCommits(
  ref: RepoRef,
  relPath: string,
  limit = 20,
  version?: string,
): Promise<CommitSummary[]> {
  if (!ref.isGit || !relPath) return [];
  const safeLimit = Math.min(Math.max(limit, 1), 100);
  const revision = version || 'HEAD';

  const out = await gitSafe(ref.dir, [
    'log',
    revision,
    `-n${safeLimit}`,
    '--follow',
    '--pretty=format:%H%x1f%h%x1f%an%x1f%aI%x1f%s%x1e',
    '--',
    relPath,
  ]);

  return toSummaries(out);
}

/** Last commit per path, resolved in a single streaming `git log` pass. */
export async function lastCommitsFor(
  ref: RepoRef,
  paths: string[],
  version?: string,
): Promise<Record<string, CommitSummary | null>> {
  const queue = [...new Set(paths)].slice(0, 200);
  const result: Record<string, CommitSummary | null> = {};
  for (const p of queue) result[p] = null;

  if (!ref.isGit || queue.length === 0) return result;

  const revision = version || 'HEAD';
  const cacheKey = `lastCommits:${ref.id}:${revision}:${queue.join('\u0000')}`;

  return cached(cacheKey, 15_000, async () => {
    const out: Record<string, CommitSummary | null> = { ...result };

    // Filter to paths that actually exist in `revision` so untracked files never trigger a full-history scan.
    const lsOut = await gitSafe(ref.dir, ['ls-tree', '-z', revision, '--', ...queue]);
    if (!lsOut) return out;

    const remainingBlobs = new Set<string>();
    const remainingTrees: string[] = [];
    const trackedPaths: string[] = [];

    for (const record of lsOut.split('\u0000')) {
      if (!record) continue;
      const tab = record.indexOf('\t');
      if (tab < 0) continue;
      const meta = record.slice(0, tab).split(/\s+/);
      const entryPath = record.slice(tab + 1);
      if (!entryPath) continue;
      trackedPaths.push(entryPath);
      if (meta[1] === 'tree') remainingTrees.push(entryPath);
      else remainingBlobs.add(entryPath);
    }

    if (trackedPaths.length === 0) return out;

    let current: CommitSummary | null = null;

    await gitSafeStreamLines(
      ref.dir,
      [
        'log',
        revision,
        '--name-only',
        '--pretty=format:\u0001%H%x1f%h%x1f%an%x1f%aI%x1f%s',
        '--',
        ...trackedPaths,
      ],
      (line) => {
        if (!line) return true;
        if (line.charCodeAt(0) === 1) {
          const [sha, shortSha, author, date, subject] = line.slice(1).split('\u001f');
          current = sha ? { sha, shortSha: shortSha ?? sha.slice(0, 7), author, date, subject } : null;
          return true;
        }
        if (!current) return true;

        if (remainingBlobs.has(line)) {
          out[line] = current;
          remainingBlobs.delete(line);
        }

        for (let i = remainingTrees.length - 1; i >= 0; i--) {
          const tree = remainingTrees[i];
          if (line.startsWith(`${tree}/`)) {
            out[tree] = current;
            remainingTrees.splice(i, 1);
          }
        }

        return remainingBlobs.size > 0 || remainingTrees.length > 0;
      },
    );

    return out;
  });
}

export async function commitDetail(ref: RepoRef, sha: string): Promise<CommitDetail> {
  if (!ref.isGit) throw notFound('repository is not a git repository');
  if (!/^[0-9a-fA-F]{4,40}$/.test(sha)) throw badRequest('invalid commit sha');

  const meta = await git(ref.dir, [
    'show',
    '-s',
    '--pretty=format:%H%x1f%h%x1f%an%x1f%ae%x1f%aI%x1f%s%x1f%b%x1f%P',
    sha,
  ]).catch(() => null);

  if (!meta) throw notFound(`commit not found: ${sha}`);

  const [fullSha, shortSha, author, authorEmail, date, subject, body, parents] = meta.split('\u001f');

  const [numstat, patch] = await Promise.all([
    gitSafe(ref.dir, ['show', '--numstat', '--format=', sha]),
    gitSafe(ref.dir, ['show', '--patch', '--no-color', '--format=', sha], { maxBuffer: 32 * 1024 * 1024 }),
  ]);

  const counts = new Map<string, { additions: number; deletions: number; binary: boolean }>();
  for (const line of (numstat ?? '').split('\n')) {
    if (!line.trim()) continue;
    const [added, removed, ...rest] = line.split('\t');
    const filePath = decodeQuotedPath(rest.join('\t'));
    if (!filePath) continue;
    counts.set(filePath, {
      additions: Number(added) || 0,
      deletions: Number(removed) || 0,
      binary: added === '-' || removed === '-',
    });
  }

  const patches = splitPatch((patch ?? '').slice(0, MAX_PATCH_CHARS));
  const paths = new Set<string>([...counts.keys(), ...patches.keys()]);
  const files: DiffFile[] = [];

  for (const filePath of [...paths].sort()) {
    const stat = counts.get(filePath) ?? { additions: 0, deletions: 0, binary: false };
    const raw = patches.get(filePath) ?? '';
    const truncated = raw.length > MAX_FILE_PATCH_CHARS;
    files.push({
      path: filePath,
      additions: stat.additions,
      deletions: stat.deletions,
      binary: stat.binary || !raw,
      patch: truncated ? raw.slice(0, MAX_FILE_PATCH_CHARS) : raw,
      truncated,
    });
  }

  return {
    sha: fullSha ?? sha,
    shortSha: shortSha ?? sha.slice(0, 7),
    author: author ?? '',
    authorEmail: authorEmail ?? '',
    date: date ?? '',
    subject: subject ?? '',
    body: (body ?? '').trim(),
    parents: (parents ?? '').split(' ').filter(Boolean),
    files,
    additions: files.reduce((sum, file) => sum + file.additions, 0),
    deletions: files.reduce((sum, file) => sum + file.deletions, 0),
  };
}
