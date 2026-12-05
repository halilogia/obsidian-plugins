import { CommandError, git, gitSafe } from '../lib/exec.js';
import { badRequest } from '../errors.js';
import type { RepoRef } from './types.js';

export interface MergeResult {
  ok: boolean;
  message: string;
  output: string;
  conflicts: string[];
}

const tail = (value: string, lines = 8): string =>
  value
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(-lines)
    .join('\n');

/**
 * Merges `source` into the currently checked-out branch with `--no-ff`.
 * Refuses on a dirty working tree or detached HEAD; aborts cleanly on conflicts.
 */
export async function mergeBranch(ref: RepoRef, source: string): Promise<MergeResult> {
  if (!ref.isGit) throw badRequest('not a git repository');
  const name = source.trim();
  if (!name) throw badRequest('source branch is required');

  const branch = (await gitSafe(ref.dir, ['rev-parse', '--abbrev-ref', 'HEAD']))?.trim() ?? '';
  if (!branch || branch === 'HEAD') throw badRequest('detached HEAD: checkout a branch first');
  if (branch === name) throw badRequest('source and target branch are the same');

  const dirty = (await gitSafe(ref.dir, ['status', '--porcelain', '--untracked-files=no']))?.trim() ?? '';
  if (dirty) throw badRequest('working tree has uncommitted changes');

  const exists = await gitSafe(ref.dir, ['rev-parse', '--verify', '--quiet', `${name}^{commit}`]);
  if (!exists) throw badRequest(`branch not found: ${name}`);

  try {
    await git(ref.dir, ['merge', '--no-ff', '--no-edit', '--no-commit', name], { timeout: 60_000 });
  } catch (error) {
    const stdout = error instanceof CommandError ? error.stdout : '';
    const stderr = error instanceof CommandError ? error.stderr : String(error);
    const combined = [stderr, stdout].filter(Boolean).join('\n');
    await gitSafe(ref.dir, ['merge', '--abort']);

    const conflicts = combined
      .split('\n')
      .filter((line) => /CONFLICT|Merge conflict/i.test(line))
      .map((line) => line.replace(/^CONFLICT[^:]*:\s*/, '').replace(/Merge conflict in\s*/, '').trim())
      .filter(Boolean);

    return {
      ok: false,
      message: conflicts.length ? 'merge conflicts' : 'merge failed',
      output: tail(combined) || tail(String(error)),
      conflicts,
    };
  }

  try {
    const output = await git(ref.dir, ['commit', '--no-edit', '-m', `Merge branch '${name}' into ${branch}`], {
      timeout: 60_000,
    });
    return { ok: true, message: 'merged', output: tail(output), conflicts: [] };
  } catch (error) {
    await gitSafe(ref.dir, ['merge', '--abort']);
    const stderr = error instanceof CommandError ? error.stderr : String(error);
    return { ok: false, message: 'merge commit failed', output: tail(stderr) || tail(String(error)), conflicts: [] };
  }
}
