import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const dir = path.join(process.env.LOCALAPPDATA ?? os.tmpdir(), 'gravityhub');

export async function readJsonFile<T>(name: string): Promise<T | null> {
  try {
    const raw = await fs.readFile(path.join(dir, name), 'utf8');
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function writeJsonFile(name: string, value: unknown): Promise<void> {
  try {
    await fs.mkdir(dir, { recursive: true });
    const target = path.join(dir, name);
    await fs.writeFile(target, JSON.stringify(value), 'utf8');
  } catch (error) {
    console.error('[gravityhub] snapshot write failed', error);
  }
}
