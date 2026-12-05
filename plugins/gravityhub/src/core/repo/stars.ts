import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

export interface StarStore {
  repos: string[];
}

const file = path.join(process.env.LOCALAPPDATA ?? os.tmpdir(), 'gravityhub', 'stars.json');

async function read(): Promise<StarStore> {
  try {
    const parsed = JSON.parse(await fs.readFile(file, 'utf8')) as Partial<StarStore>;
    if (Array.isArray(parsed.repos)) return { repos: parsed.repos.filter((id): id is string => typeof id === 'string') };
  } catch {
    /* first run */
  }
  return { repos: [] };
}

async function write(store: StarStore): Promise<void> {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(store, null, 2), 'utf8');
  await fs.rename(tmp, file);
}

export async function listStars(): Promise<string[]> {
  return (await read()).repos.sort();
}

export async function toggleStar(repoId: string): Promise<boolean> {
  const store = await read();
  const index = store.repos.indexOf(repoId);
  const starred = index < 0;
  if (starred) store.repos.push(repoId);
  else store.repos.splice(index, 1);
  await write(store);
  return starred;
}
