import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { badRequest, notFound } from '../errors.js';
import { gitSafe } from '../lib/exec.js';
import { mergeBranch, type MergeResult } from './merge.js';
import type { RepoRef } from './types.js';

export interface PullRequest {
  id: string;
  repoId: string;
  number: number;
  title: string;
  body: string;
  source: string;
  target: string;
  state: 'open' | 'merged' | 'closed';
  author: string;
  createdAt: string;
  mergedAt: string | null;
}

interface PullFile {
  version: 1;
  nextNumber: Record<string, number>;
  pulls: PullRequest[];
}

const storageDir = path.join(process.env.LOCALAPPDATA ?? os.tmpdir(), 'gravityhub');
const storageFile = path.join(storageDir, 'pulls.json');

let queue: Promise<unknown> = Promise.resolve();
const serialize = <T>(task: () => Promise<T>): Promise<T> => {
  const run = queue.then(task, task);
  queue = run.catch(() => undefined);
  return run;
};

async function readStore(): Promise<PullFile> {
  try {
    const parsed = JSON.parse(await fs.readFile(storageFile, 'utf8')) as PullFile;
    if (parsed && Array.isArray(parsed.pulls)) return parsed;
  } catch {
    /* first run */
  }
  return { version: 1, nextNumber: {}, pulls: [] };
}

async function writeStore(store: PullFile): Promise<void> {
  await fs.mkdir(storageDir, { recursive: true });
  const tmp = `${storageFile}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(store, null, 2), 'utf8');
  await fs.rename(tmp, storageFile);
}

export async function listPulls(repoId: string): Promise<PullRequest[]> {
  return serialize(async () => {
    const store = await readStore();
    return store.pulls.filter((pull) => pull.repoId === repoId).sort((a, b) => b.number - a.number);
  });
}

export async function createPull(
  repoId: string,
  input: { title: string; body?: string; source: string; target: string; author: string },
): Promise<PullRequest> {
  const title = input.title.trim();
  const source = input.source.trim();
  const target = input.target.trim();
  if (!title) throw badRequest('pull request title is required');
  if (!source || !target) throw badRequest('source and target are required');
  if (source === target) throw badRequest('source and target branch are the same');

  return serialize(async () => {
    const store = await readStore();
    const number = (store.nextNumber[repoId] ?? 0) + 1;
    store.nextNumber[repoId] = number;

    const pull: PullRequest = {
      id: `${repoId}#${number}`,
      repoId,
      number,
      title,
      body: (input.body ?? '').trim(),
      source,
      target,
      state: 'open',
      author: input.author,
      createdAt: new Date().toISOString(),
      mergedAt: null,
    };

    store.pulls.push(pull);
    await writeStore(store);
    return pull;
  });
}

export async function closePull(repoId: string, number: number): Promise<PullRequest | null> {
  return serialize(async () => {
    const store = await readStore();
    const pull = store.pulls.find((item) => item.repoId === repoId && item.number === number);
    if (!pull) return null;
    pull.state = 'closed';
    await writeStore(store);
    return pull;
  });
}

/** Merges the pull request's source branch into the current branch, then records the result. */
export async function mergePull(
  ref: RepoRef,
  number: number,
): Promise<{ pull: PullRequest | null; merge: MergeResult }> {
  const store = await readStore();
  const pull = store.pulls.find((item) => item.repoId === ref.id && item.number === number);
  if (!pull) throw notFound(`pull request not found: #${number}`);
  if (pull.state !== 'open') throw badRequest('pull request is not open');

  const current = (await gitSafe(ref.dir, ['rev-parse', '--abbrev-ref', 'HEAD']))?.trim() ?? '';
  if (current && current !== pull.target) {
    throw badRequest(`checkout '${pull.target}' before merging`);
  }

  const merge = await mergeBranch(ref, pull.source);
  if (merge.ok) {
    pull.state = 'merged';
    pull.mergedAt = new Date().toISOString();
    await writeStore(store);
  }

  return { pull, merge };
}
