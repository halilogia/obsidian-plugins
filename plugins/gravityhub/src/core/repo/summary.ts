import fs from 'node:fs/promises';
import path from 'node:path';
import { gitSafe } from '../lib/exec.js';
import { walkFiles } from '../lib/fs-utils.js';
import { summarizeLanguages } from '../lib/languages.js';
import { describeRepo } from './description.js';
import type { CommitSummary, RepoRef, RepoSummary } from './types.js';

interface GitMeta {
  branch: string | null;
  remote: string | null;
  upstream: string | null;
  ahead: number;
  behind: number;
  pushCount: number;
  lastPush: string | null;
  dirty: boolean;
  changedFiles: number;
  commitCount: number;
  lastCommit: CommitSummary | null;
}

const EMPTY_META: GitMeta = {
  branch: null,
  remote: null,
  upstream: null,
  ahead: 0,
  behind: 0,
  pushCount: 0,
  lastPush: null,
  dirty: false,
  changedFiles: 0,
  commitCount: 0,
  lastCommit: null,
};

async function listFiles(ref: RepoRef): Promise<string[]> {
  if (ref.isGit) {
    const out = await gitSafe(ref.dir, ['ls-files'], { maxBuffer: 8 * 1024 * 1024 });
    if (out && out.trim()) {
      const tracked = out.split('\n').filter(Boolean);
      if (tracked.length > 0) return tracked.slice(0, 20_000);
    }
  }
  return walkFiles(ref.dir, 3000);
}

/** Reads branch + upstream + ahead/behind from the first `##` line of `git status --branch`. */
function parseStatusBranch(firstLine: string): {
  branch: string | null;
  upstream: string | null;
  ahead: number;
  behind: number;
} {
  const empty = { branch: null, upstream: null, ahead: 0, behind: 0 };
  if (!firstLine.startsWith('## ')) return empty;

  const body = firstLine.slice(3).trim();
  if (!body || body.startsWith('HEAD ')) return empty;

  const unborn = /^(?:No commits yet on|Initial commit on) (.+)$/.exec(body);
  if (unborn) {
    return { branch: unborn[1]?.trim() || null, upstream: null, ahead: 0, behind: 0 };
  }

  const [branchPart, rest] = body.split('...');
  const branch = branchPart?.trim() || null;
  if (!rest) return { branch, upstream: null, ahead: 0, behind: 0 };

  const [upstream, flagsRaw] = rest.split(' [');
  const flags = (flagsRaw ?? '').replace(']', '');
  const ahead = Number(/ahead (\d+)/.exec(flags)?.[1] ?? 0);
  const behind = Number(/behind (\d+)/.exec(flags)?.[1] ?? 0);

  return { branch, upstream: upstream?.trim() || null, ahead, behind };
}

async function readOriginFromConfig(gitDir: string): Promise<string | null> {
  try {
    const raw = await fs.readFile(path.join(gitDir, 'config'), 'utf8');
    let inOrigin = false;
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (trimmed.startsWith('[')) {
        inOrigin = trimmed === '[remote "origin"]';
        continue;
      }
      if (inOrigin && trimmed.startsWith('url')) {
        const eq = trimmed.indexOf('=');
        if (eq > 0 && trimmed.slice(0, eq).trim() === 'url') {
          return trimmed.slice(eq + 1).trim() || null;
        }
      }
    }
  } catch {
    /* ignore */
  }
  return null;
}

async function collectFiles(dir: string, out: string[]): Promise<void> {
  let entries: import('node:fs').Dirent[];
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  const subdirs: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) subdirs.push(full);
    else if (entry.isFile()) out.push(full);
  }
  if (subdirs.length > 0) {
    await Promise.all(subdirs.map((sub) => collectFiles(sub, out)));
  }
}

/** Push events are recorded in the remote-tracking reflog as "update by push". */
async function readPushHistory(
  ref: RepoRef,
  isGitDir: boolean,
): Promise<{ pushCount: number; lastPush: string | null }> {
  if (isGitDir) {
    const remoteLogsDir = path.join(ref.dir, '.git', 'logs', 'refs', 'remotes');
    const files: string[] = [];
    await collectFiles(remoteLogsDir, files);
    if (files.length === 0) return { pushCount: 0, lastPush: null };

    const contents = await Promise.all(files.map((file) => fs.readFile(file, 'utf8').catch(() => '')));
    let pushCount = 0;
    let maxTs = -1;

    for (const raw of contents) {
      if (!raw) continue;
      for (const line of raw.split('\n')) {
        if (!line.includes('update by push')) continue;
        pushCount += 1;
        const tab = line.indexOf('\t');
        if (tab <= 0) continue;
        const match = /\s(\d+)\s+[+-]\d{4}$/.exec(line.slice(0, tab));
        if (match) {
          const ts = Number(match[1]);
          if (ts > maxTs) maxTs = ts;
        }
      }
    }

    return {
      pushCount,
      lastPush: maxTs >= 0 ? new Date(maxTs * 1000).toISOString() : null,
    };
  }

  const reflog = await gitSafe(ref.dir, ['reflog', 'show', '--glob=refs/remotes/*', '--date=iso'], {
    maxBuffer: 8 * 1024 * 1024,
  });
  if (!reflog) return { pushCount: 0, lastPush: null };

  let pushCount = 0;
  let lastPush: string | null = null;

  for (const line of reflog.split('\n')) {
    if (!line.includes('update by push')) continue;
    pushCount += 1;
    if (lastPush) continue;
    const match = /@\{([^}]+)\}/.exec(line);
    if (match) lastPush = match[1].trim();
  }

  return { pushCount, lastPush };
}

async function readGitMeta(ref: RepoRef): Promise<GitMeta> {
  if (!ref.isGit) return EMPTY_META;

  const gitPath = path.join(ref.dir, '.git');
  const gitStat = await fs.stat(gitPath).catch(() => null);
  const isGitDir = Boolean(gitStat?.isDirectory());

  const [remote, status, commitCount, log, pushes] = await Promise.all([
    isGitDir ? readOriginFromConfig(gitPath) : gitSafe(ref.dir, ['remote', 'get-url', 'origin']).then((v) => v?.trim() || null),
    gitSafe(ref.dir, ['status', '--porcelain', '--branch', '--untracked-files=no']),
    gitSafe(ref.dir, ['rev-list', '--count', 'HEAD']),
    gitSafe(ref.dir, ['log', '-1', '--pretty=format:%H%x1f%h%x1f%an%x1f%aI%x1f%s']),
    readPushHistory(ref, isGitDir),
  ]);

  const lines = (status ?? '').split('\n').filter(Boolean);
  const tracking = parseStatusBranch(lines[0] ?? '');
  const changedFiles = lines.filter((line) => !line.startsWith('## ')).length;

  let lastCommit: CommitSummary | null = null;
  if (log && log.trim()) {
    const [sha, shortSha, author, date, subject] = log.trim().split('\u001f');
    if (sha) lastCommit = { sha, shortSha: shortSha ?? sha.slice(0, 7), author, date, subject };
  }

  return {
    branch: tracking.branch,
    remote,
    upstream: tracking.upstream,
    ahead: tracking.ahead,
    behind: tracking.behind,
    pushCount: pushes.pushCount,
    lastPush: pushes.lastPush,
    dirty: changedFiles > 0,
    changedFiles,
    commitCount: Number(commitCount?.trim() ?? 0) || 0,
    lastCommit,
  };
}

export async function buildSummary(ref: RepoRef, owner: string): Promise<RepoSummary> {
  const [files, meta, description, stat] = await Promise.all([
    listFiles(ref),
    readGitMeta(ref),
    describeRepo(ref.dir, ref.id),
    fs.stat(ref.dir).catch(() => null),
  ]);

  return {
    id: ref.id,
    group: ref.group,
    name: ref.name,
    owner,
    description,
    isGit: ref.isGit,
    archived: ref.archived,
    branch: meta.branch,
    remote: meta.remote,
    upstream: meta.upstream,
    ahead: meta.ahead,
    behind: meta.behind,
    pushCount: meta.pushCount,
    lastPush: meta.lastPush,
    dirty: meta.dirty,
    changedFiles: meta.changedFiles,
    fileCount: files.length,
    commitCount: meta.commitCount,
    lastCommit: meta.lastCommit,
    updatedAt: meta.lastCommit?.date ?? stat?.mtime.toISOString() ?? null,
    languages: summarizeLanguages(files),
    path: ref.dir,
  };
}

export async function listBranches(ref: RepoRef): Promise<string[]> {
  if (!ref.isGit) return [];
  const out = await gitSafe(ref.dir, ['branch', '--list', '--format=%(refname:short)']);
  return (out ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b));
}
