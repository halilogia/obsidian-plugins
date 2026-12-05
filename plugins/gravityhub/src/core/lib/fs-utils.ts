import fs from 'node:fs/promises';
import path from 'node:path';

export const exists = async (target: string): Promise<boolean> => {
  try {
    await fs.access(target);
    return true;
  } catch {
    return false;
  }
};

export const isDirectory = async (target: string): Promise<boolean> => {
  try {
    const stat = await fs.stat(target);
    return stat.isDirectory();
  } catch {
    return false;
  }
};

export const fileSize = async (target: string): Promise<number> => {
  try {
    const stat = await fs.stat(target);
    return stat.size;
  } catch {
    return 0;
  }
};

export async function readJson<T>(target: string): Promise<T | null> {
  try {
    return JSON.parse(await fs.readFile(target, 'utf8')) as T;
  } catch {
    return null;
  }
}

/** Runs `fn` over `items` with at most `concurrency` in flight at once, preserving order. */
export async function mapWithConcurrency<T, R>(
  items: readonly T[],
  concurrency: number,
  fn: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  if (items.length === 0) return [];
  const results = new Array<R>(items.length);
  let next = 0;
  const workers = Math.min(Math.max(1, concurrency), items.length);

  await Promise.all(
    Array.from({ length: workers }, async () => {
      while (true) {
        const index = next++;
        if (index >= items.length) return;
        results[index] = await fn(items[index], index);
      }
    }),
  );

  return results;
}

/** Depth-bounded file walk used for unversioned folders (git repos use `git ls-files`). */
export async function walkFiles(root: string, limit = 3000, maxDepth = 6): Promise<string[]> {
  const results: string[] = [];

  async function visit(dir: string, depth: number): Promise<void> {
    if (results.length >= limit || depth > maxDepth) return;
    let entries: import('node:fs').Dirent[];
    try {
      entries = await fs.readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    const subdirs: string[] = [];
    for (const entry of entries) {
      if (results.length >= limit) return;
      if (entry.name.startsWith('.')) continue;
      if (entry.name === 'node_modules' || entry.name === '__pycache__') continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) subdirs.push(full);
      else if (entry.isFile()) results.push(path.relative(root, full).split(path.sep).join('/'));
    }
    if (subdirs.length > 0 && results.length < limit && depth < maxDepth) {
      await Promise.all(subdirs.map((sub) => visit(sub, depth + 1)));
    }
  }

  await visit(root, 0);
  return results;
}

export const isBinaryBuffer = (buffer: Buffer): boolean => {
  const sample = buffer.subarray(0, 8000);
  return sample.includes(0);
};
