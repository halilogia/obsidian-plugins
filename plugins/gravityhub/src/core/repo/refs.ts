import { git, gitSafe } from '../lib/exec.js';
import { badRequest, notFound } from '../errors.js';
import { toPosix } from '../lib/paths.js';
import type { RepoRef, TreeEntry } from './types.js';

/** Sentinel for "read the working tree" (no ref). */
export const WORKTREE = '';

export async function currentBranch(ref: RepoRef): Promise<string | null> {
  const out = await gitSafe(ref.dir, ['rev-parse', '--abbrev-ref', 'HEAD']);
  const branch = out?.trim();
  return branch && branch !== 'HEAD' ? branch : null;
}

export async function refExists(ref: RepoRef, name: string): Promise<boolean> {
  const out = await gitSafe(ref.dir, ['rev-parse', '--verify', '--quiet', `${name}^{commit}`]);
  return Boolean(out && out.trim());
}

/** Normalizes a requested ref: empty/undefined or the current branch means "working tree". */
export async function normalizeRef(ref: RepoRef, requested?: string | null): Promise<string> {
  if (!requested) return WORKTREE;
  const name = requested.trim();
  if (!name) return WORKTREE;

  const current = await currentBranch(ref);
  if (current && current === name) return WORKTREE;

  if (!(await refExists(ref, name))) throw notFound(`branch not found: ${name}`);
  return name;
}

function parseLsTree(output: string): TreeEntry[] {
  const entries: TreeEntry[] = [];

  for (const record of output.split('\u0000')) {
    if (!record.trim()) continue;
    const tabIndex = record.indexOf('\t');
    if (tabIndex < 0) continue;

    const meta = record.slice(0, tabIndex).trim().split(/\s+/);
    const name = record.slice(tabIndex + 1);
    const type = meta[1];
    if (type !== 'blob' && type !== 'tree') continue;

    entries.push({
      name,
      path: '',
      type: type === 'tree' ? 'dir' : 'file',
      size: type === 'blob' ? Number(meta[3] ?? 0) || 0 : 0,
    });
  }

  return entries;
}

/** Lists a directory at a specific git ref (branch, tag or commit) without touching the working tree. */
export async function listTreeAtRef(ref: RepoRef, relPath: string, name: string): Promise<TreeEntry[]> {
  const dir = relPath.replace(/^\/+|\/+$/g, '');
  const spec = dir ? `${name}:${dir}` : `${name}^{tree}`;

  const output = await git(ref.dir, ['ls-tree', '-l', '-z', spec]).catch(() => {
    throw notFound(`path not found on ${name}: ${relPath || '/'}`);
  });

  return parseLsTree(output)
    .map((entry) => ({ ...entry, path: dir ? `${dir}/${entry.name}` : entry.name }))
    .sort((a, b) => {
      if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
      return a.name.localeCompare(b.name, 'tr');
    });
}

export interface RefBlob {
  text: string | null;
  size: number;
  binary: boolean;
  truncated: boolean;
}

const MAX_REF_BLOB_BYTES = 1024 * 1024;

/** Reads a file at a git ref. Images stay unsupported here (working tree only) by design. */
export async function readBlobAtRef(ref: RepoRef, relPath: string, name: string): Promise<RefBlob> {
  if (!relPath) throw badRequest('path is required');
  const spec = `${name}:${toPosix(relPath)}`;

  const sizeRaw = await gitSafe(ref.dir, ['cat-file', '-s', spec]);
  if (sizeRaw === null) throw notFound(`file not found on ${name}: ${relPath}`);

  const size = Number(sizeRaw.trim()) || 0;
  if (size > MAX_REF_BLOB_BYTES) {
    return { text: null, size, binary: false, truncated: true };
  }

  const raw = await gitSafe(ref.dir, ['show', spec], { maxBuffer: 8 * 1024 * 1024 });
  if (raw === null) throw notFound(`file not found on ${name}: ${relPath}`);

  const binary = raw.includes('\u0000');
  return { text: binary ? null : raw, size, binary, truncated: false };
}

/** All tracked file paths at a ref (used by the file finder). */
export async function listFilesAtRef(ref: RepoRef, name?: string): Promise<string[]> {
  const args = name
    ? ['ls-tree', '-r', '--name-only', '-z', name]
    : ['ls-files', '-z'];
  const out = await gitSafe(ref.dir, args, { maxBuffer: 16 * 1024 * 1024 });
  if (!out) return [];
  return out.split('\u0000').filter(Boolean).slice(0, 50_000);
}

/** README content at a ref, mirroring the candidate list used for the working tree. */
export async function readReadmeAtRef(
  ref: RepoRef,
  name: string,
): Promise<{ name: string; markdown: string } | null> {
  const candidates = ['README.md', 'readme.md', 'README.MD', 'README.markdown', 'README.rst', 'README.txt', 'Readme.md'];

  for (const candidate of candidates) {
    const content = await gitSafe(ref.dir, ['show', `${name}:${candidate}`], { maxBuffer: 4 * 1024 * 1024 });
    if (content !== null) return { name: candidate, markdown: content.slice(0, 400_000) };
  }

  return null;
}
