import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { cached, invalidate } from '../lib/cache.js';
import { readJson } from '../lib/fs-utils.js';

const DESC_FILE = path.join(process.env.LOCALAPPDATA ?? os.tmpdir(), 'gravityhub', 'descriptions.json');
const DESC_CACHE_KEY = 'descriptions:map';

async function readCustomDescriptions(): Promise<Record<string, string>> {
  return cached(DESC_CACHE_KEY, 60_000, async () => {
    try {
      const parsed = JSON.parse(await fs.readFile(DESC_FILE, 'utf8')) as unknown;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, string>;
      }
    } catch {
      /* first run */
    }
    return {};
  });
}

export async function getCustomDescription(repoId: string): Promise<string | null> {
  const map = await readCustomDescriptions();
  const value = map[repoId];
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

export async function setCustomDescription(repoId: string, description: string): Promise<string> {
  const map = { ...(await readCustomDescriptions()) };
  const trimmed = description.trim().slice(0, 200);
  if (trimmed) map[repoId] = trimmed;
  else delete map[repoId];

  await fs.mkdir(path.dirname(DESC_FILE), { recursive: true });
  const tmp = `${DESC_FILE}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(map, null, 2), 'utf8');
  await fs.rename(tmp, DESC_FILE);
  invalidate(DESC_CACHE_KEY);
  return trimmed;
}

const README_CANDIDATES = ['README.md', 'readme.md', 'README.MD', 'README.markdown', 'README.rst', 'README.txt', 'Readme.md'];

export async function findReadme(dir: string): Promise<string | null> {
  let entries: string[];
  try {
    entries = await fs.readdir(dir);
  } catch {
    return null;
  }
  const entrySet = new Set(entries);
  for (const candidate of README_CANDIDATES) {
    if (entrySet.has(candidate)) return candidate;
  }
  return entries.find((name) => /^readme(\.(md|markdown|rst|txt))?$/i.test(name)) ?? null;
}

export async function readReadme(dir: string): Promise<{ name: string; markdown: string } | null> {
  const name = await findReadme(dir);
  if (!name) return null;
  try {
    const raw = await fs.readFile(path.join(dir, name), 'utf8');
    return { name, markdown: raw.slice(0, 400_000) };
  } catch {
    return null;
  }
}

const cleanLine = (line: string): string =>
  line
    .replace(/<[^>]+>/g, '')
    .replace(/!\[[^\]]*]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)]\([^)]*\)/g, '$1')
    .replace(/[*_`>#]/g, '')
    .trim();

/** Description: custom local override first, then package.json, otherwise first README paragraph. */
export async function describeRepo(dir: string, repoId?: string): Promise<string> {
  if (repoId) {
    const custom = await getCustomDescription(repoId);
    if (custom) return custom;
  }

  const pkg = await readJson<{ description?: string }>(path.join(dir, 'package.json'));
  if (pkg?.description?.trim()) return pkg.description.trim().slice(0, 200);

  const readme = await readReadme(dir);
  if (!readme) return '';

  const lines = readme.markdown.split(/\r?\n/);
  const paragraph: string[] = [];

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      if (paragraph.length > 0) break;
      continue;
    }
    if (/^#{1,6}\s/.test(line)) continue;
    if (/^[=-]{3,}$/.test(line)) continue;
    if (/^(\[!\[|!\[|<p align|<div|<img)/i.test(line)) continue;
    if (/^(\||```|---)/.test(line)) continue;
    paragraph.push(line);
    if (paragraph.join(' ').length > 200) break;
  }

  return cleanLine(paragraph.join(' ')).slice(0, 200);
}
