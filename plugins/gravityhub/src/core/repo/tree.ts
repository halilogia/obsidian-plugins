import fs from 'node:fs/promises';
import path from 'node:path';
import { MAX_TREE_ENTRIES } from '../config.js';
import { isDirectory, mapWithConcurrency } from '../lib/fs-utils.js';
import { badRequest, notFound } from '../errors.js';
import { relativePosix, safeResolve, toPosix } from '../lib/paths.js';
import type { RepoRef, TreeEntry } from './types.js';

export async function listTree(ref: RepoRef, relPath: string): Promise<TreeEntry[]> {
  const target = safeResolve(ref.dir, relPath);
  if (!(await isDirectory(target))) throw notFound(`not a directory: ${relPath || '/'}`);

  const entries = (await fs.readdir(target, { withFileTypes: true })).slice(0, MAX_TREE_ENTRIES);
  const mapped: TreeEntry[] = [];
  const fileEntries: { name: string; full: string; entryPath: string }[] = [];

  for (const entry of entries) {
    if (entry.name === '.git') continue;
    const full = path.join(target, entry.name);
    const entryPath = relativePosix(ref.dir, full);
    if (entry.isDirectory()) {
      mapped.push({ name: entry.name, path: entryPath, type: 'dir', size: 0 });
    } else if (entry.isFile()) {
      fileEntries.push({ name: entry.name, full, entryPath });
    }
  }

  const fileItems = await mapWithConcurrency(fileEntries, 32, async (item): Promise<TreeEntry> => {
    const stat = await fs.stat(item.full).catch(() => null);
    return { name: item.name, path: item.entryPath, type: 'file', size: stat?.size ?? 0 };
  });
  mapped.push(...fileItems);

  return mapped.sort((a, b) => {
    if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
    return a.name.localeCompare(b.name, 'tr');
  });
}

export async function resolveBlobPath(ref: RepoRef, relPath: string): Promise<{ abs: string; rel: string }> {
  if (!relPath) throw badRequest('path is required');
  const abs = safeResolve(ref.dir, relPath);
  const stat = await fs.stat(abs).catch(() => null);
  if (!stat) throw notFound(`file not found: ${relPath}`);
  if (stat.isDirectory()) throw badRequest(`path is a directory: ${relPath}`);
  return { abs, rel: toPosix(path.relative(ref.dir, abs)) };
}
