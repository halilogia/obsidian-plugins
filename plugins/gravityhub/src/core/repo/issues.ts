import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

export interface IssueComment {
  id: string;
  author: string;
  body: string;
  createdAt: string;
}

export interface Issue {
  id: string;
  repoId: string;
  number: number;
  title: string;
  body: string;
  state: 'open' | 'closed';
  labels: string[];
  author: string;
  createdAt: string;
  updatedAt: string;
  comments: IssueComment[];
}

interface IssueFile {
  version: 1;
  nextNumber: Record<string, number>;
  issues: Issue[];
}

const storageDir = path.join(process.env.LOCALAPPDATA ?? os.tmpdir(), 'gravityhub');
const storageFile = path.join(storageDir, 'issues.json');

let queue: Promise<unknown> = Promise.resolve();

function serialize<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.catch(() => undefined);
  return run;
}

async function readStore(): Promise<IssueFile> {
  try {
    const raw = await fs.readFile(storageFile, 'utf8');
    const parsed = JSON.parse(raw) as IssueFile;
    if (parsed && Array.isArray(parsed.issues)) return parsed;
  } catch {
    /* first run or unreadable file */
  }
  return { version: 1, nextNumber: {}, issues: [] };
}

async function writeStore(store: IssueFile): Promise<void> {
  await fs.mkdir(storageDir, { recursive: true });
  const tmp = `${storageFile}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(store, null, 2), 'utf8');
  await fs.rename(tmp, storageFile);
}

const now = (): string => new Date().toISOString();

export async function listIssues(repoId: string): Promise<Issue[]> {
  return serialize(async () => {
    const store = await readStore();
    return store.issues
      .filter((issue) => issue.repoId === repoId)
      .sort((a, b) => b.number - a.number);
  });
}

export async function createIssue(
  repoId: string,
  input: { title: string; body?: string; labels?: string[]; author: string },
): Promise<Issue> {
  const title = input.title.trim();
  if (!title) throw new Error('issue title is required');

  return serialize(async () => {
    const store = await readStore();
    const number = (store.nextNumber[repoId] ?? 0) + 1;
    store.nextNumber[repoId] = number;

    const issue: Issue = {
      id: `${repoId}#${number}`,
      repoId,
      number,
      title,
      body: (input.body ?? '').trim(),
      state: 'open',
      labels: (input.labels ?? []).map((label) => label.trim()).filter(Boolean),
      author: input.author,
      createdAt: now(),
      updatedAt: now(),
      comments: [],
    };

    store.issues.push(issue);
    await writeStore(store);
    return issue;
  });
}

export async function setIssueState(repoId: string, number: number, state: 'open' | 'closed'): Promise<Issue | null> {
  return serialize(async () => {
    const store = await readStore();
    const issue = store.issues.find((item) => item.repoId === repoId && item.number === number);
    if (!issue) return null;
    issue.state = state;
    issue.updatedAt = now();
    await writeStore(store);
    return issue;
  });
}

export async function addIssueComment(
  repoId: string,
  number: number,
  input: { author: string; body: string },
): Promise<Issue | null> {
  const body = input.body.trim();
  if (!body) throw new Error('comment body is required');

  return serialize(async () => {
    const store = await readStore();
    const issue = store.issues.find((item) => item.repoId === repoId && item.number === number);
    if (!issue) return null;
    issue.comments.push({
      id: `${issue.id}:c${issue.comments.length + 1}`,
      author: input.author,
      body,
      createdAt: now(),
    });
    issue.updatedAt = now();
    await writeStore(store);
    return issue;
  });
}
