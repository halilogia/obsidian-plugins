import fs from 'node:fs/promises';
import path from 'node:path';
import { git, gitSafe } from '../lib/exec.js';
import { exists } from '../lib/fs-utils.js';
import { badRequest } from '../errors.js';

export interface CreateRepoInput {
  name: string;
  group?: string;
  description?: string;
  /** Initialize a git repository with an initial commit (default true). */
  initGit?: boolean;
}

export interface CreatedRepo {
  id: string;
  path: string;
  gitInit: boolean;
}

const SEGMENT_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._ -]*$/;

/** Scaffolds a new repository folder under the configured root. Never overwrites. */
export async function createRepository(
  root: string,
  input: CreateRepoInput,
  identity: { name: string; email: string },
): Promise<CreatedRepo> {
  const name = input.name.trim();
  if (!name || !SEGMENT_PATTERN.test(name)) throw badRequest('invalid repository name');

  const group = (input.group ?? '').trim();
  if (group && !SEGMENT_PATTERN.test(group)) throw badRequest('invalid group name');

  const dir = path.join(root, group, name);
  const relative = path.relative(root, dir);
  if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) {
    throw badRequest('repository path escapes the root folder');
  }

  if (await exists(dir)) throw badRequest(`folder already exists: ${relative}`);

  await fs.mkdir(dir, { recursive: true });
  const description = (input.description ?? '').trim();
  await fs.writeFile(path.join(dir, 'README.md'), `# ${name}\n\n${description}\n`, 'utf8');

  let gitInit = false;
  if (input.initGit !== false) {
    const authorName = identity.name || 'GravityHub';
    const authorEmail = identity.email || 'local@gravityhub';

    try {
      await git(dir, ['init']);
      await git(dir, ['add', '.']);
      await git(dir, [
        '-c',
        `user.name=${authorName}`,
        '-c',
        `user.email=${authorEmail}`,
        'commit',
        '-m',
        'chore: initial commit',
      ]);
      gitInit = true;
    } catch {
      // Folder stays usable even when git refuses (e.g. no identity configured anywhere).
      await gitSafe(dir, ['add', '.']);
      gitInit = false;
    }
  }

  return { id: group ? `${group}/${name}` : name, path: dir, gitInit };
}
