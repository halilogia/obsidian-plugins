import { CommandError, git, gitSafe } from '../lib/exec.js';
import { badRequest } from '../errors.js';
import type { RepoRef } from './types.js';

export interface PushResult {
  ok: boolean;
  /** Short human-readable summary (Turkish UI text lives in the app layer). */
  message: string;
  branch: string;
  /** Raw git output, trimmed to the last few lines. */
  output: string;
}

const tail = (value: string, lines = 6): string =>
  value
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(-lines)
    .join('\n');

/**
 * Pushes the current branch of one repository. Never forces, never pushes tags or
 * other branches. When the branch has no upstream yet, `--set-upstream` is used.
 */
export async function pushRepo(ref: RepoRef): Promise<PushResult> {
  if (!ref.isGit) throw badRequest('not a git repository');

  const branch = (await gitSafe(ref.dir, ['rev-parse', '--abbrev-ref', 'HEAD']))?.trim() ?? '';
  if (!branch || branch === 'HEAD') throw badRequest('detached HEAD: checkout a branch first');

  const remote = (await gitSafe(ref.dir, ['remote', 'get-url', 'origin']))?.trim() ?? '';
  if (!remote) throw badRequest('no origin remote configured');

  const upstream = (await gitSafe(ref.dir, ['rev-parse', '--abbrev-ref', '@{u}']))?.trim() ?? '';
  const args = upstream ? ['push', 'origin', branch] : ['push', '--set-upstream', 'origin', branch];

  try {
    const output = await git(ref.dir, args, { timeout: 180_000, maxBuffer: 8 * 1024 * 1024 });
    return { ok: true, message: 'push completed', branch, output: tail(output) };
  } catch (error) {
    if (error instanceof CommandError) {
      return { ok: false, message: 'push rejected by git', branch, output: tail(error.stderr || error.message) };
    }
    throw error;
  }
}
