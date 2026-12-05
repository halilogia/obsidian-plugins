import { git, gitSafe } from '../lib/exec.js';
import { badRequest } from '../errors.js';
import type { RepoRef } from './types.js';

export interface TagInfo {
  name: string;
  shortSha: string;
  date: string;
  subject: string;
}

export interface TagResult {
  ok: boolean;
  name: string;
  output: string;
}

/** Lightweight tags list, newest first. Annotated tag dates fall back to the tagged commit date. */
export async function listTags(ref: RepoRef): Promise<TagInfo[]> {
  if (!ref.isGit) return [];

  const out = await gitSafe(ref.dir, [
    'for-each-ref',
    '--sort=-creatordate',
    '--format=%(refname:short)|%(objectname:short)|%(creatordate:iso-strict)|%(contents:subject)',
    'refs/tags',
  ]);

  if (!out) return [];

  return out
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const parts = line.split('|');
      const name = parts[0] ?? '';
      const shortSha = parts[1] ?? '';
      const date = parts[2] ?? '';
      const subject = parts.slice(3).join('|').split('\n')[0] ?? '';
      return { name, shortSha, date, subject };
    });
}

const TAG_NAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._/-]*$/;

/** Creates a lightweight tag, or an annotated one when a message is provided. */
export async function createTag(ref: RepoRef, input: { name: string; message?: string }): Promise<TagResult> {
  if (!ref.isGit) throw badRequest('not a git repository');

  const name = input.name.trim();
  if (!name || !TAG_NAME_PATTERN.test(name) || name.includes('..')) throw badRequest('invalid tag name');

  const existing = await gitSafe(ref.dir, ['rev-parse', '--verify', '--quiet', `refs/tags/${name}`]);
  if (existing) throw badRequest(`tag already exists: ${name}`);

  const message = (input.message ?? '').trim();
  const args = message ? ['tag', '-a', name, '-m', message] : ['tag', name];

  try {
    const output = await git(ref.dir, args);
    return { ok: true, name, output: output.trim() };
  } catch (error) {
    return { ok: false, name, output: String(error instanceof Error ? error.message : error) };
  }
}
