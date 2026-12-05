import fs from 'node:fs/promises';
import path from 'node:path';
import { cached } from '../lib/cache.js';
import { toPosix } from '../lib/paths.js';
import type { RepoRef } from './types.js';

const MAX_DEPTH = 6;

const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  'dist',
  'build',
  'out',
  '.next',
  '.nuxt',
  '.venv',
  'venv',
  'target',
  '__pycache__',
  '.idea',
  '.gradle',
  'Library',
  'obj',
  'Temp',
  '.turbo',
  '.cache',
  'coverage',
]);

/** Files that mark a folder as a project when it has no `.git` directory. */
const PROJECT_FILES = new Set([
  'package.json',
  'project.godot',
  'Cargo.toml',
  'pyproject.toml',
  'go.mod',
  'pubspec.yaml',
  'composer.json',
  'tsconfig.json',
  'CMakeLists.txt',
  'Makefile',
  'index.html',
]);

const PROJECT_EXTENSIONS = ['.csproj', '.sln', '.uproject', '.gproj'];

/** Top-level folders treated as an archive: their repos are hidden by default in the UI. */
const DEFAULT_ARCHIVE_SEGMENTS = ['archives', 'archive', 'arsiv', 'arşiv', 'eski-projeler'];

export interface DiscoverOptions {
  /** Deprecated: unversioned project folders are always discovered and filtered in the UI. */
  includeUnversioned?: boolean;
  /** Folder names treated as archives (case-insensitive). */
  archiveFolders?: string[];
}

interface DiscoveredDir {
  dir: string;
  isGit: boolean;
}

const DISCOVER_TTL = 15_000;

/**
 * Layout-agnostic walk: any folder holding `.git` is a repository, at any depth.
 * Folders with project markers but no git are optional (see DiscoverOptions).
 * Group names are derived from the real parent path; no folder layout is assumed.
 */
async function walk(dir: string, depth: number, out: DiscoveredDir[]): Promise<void> {
  let entries: import('node:fs').Dirent[];
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }

  if (entries.some((entry) => entry.name === '.git')) {
    out.push({ dir, isGit: true });
    return;
  }
  if (depth >= MAX_DEPTH) return;

  const subdirs: string[] = [];
  for (const entry of entries) {
    if (entry.isFile()) {
      if (
        depth > 0 &&
        (PROJECT_FILES.has(entry.name) || PROJECT_EXTENSIONS.some((ext) => entry.name.endsWith(ext)))
      ) {
        out.push({ dir, isGit: false });
        return;
      }
      continue;
    }
    if (entry.isDirectory() && !entry.name.startsWith('.') && !SKIP_DIRS.has(entry.name)) {
      subdirs.push(path.join(dir, entry.name));
    }
  }

  if (subdirs.length > 0) {
    await Promise.all(subdirs.map((sub) => walk(sub, depth + 1, out)));
  }
}

export async function discoverRepos(root: string, options: DiscoverOptions = {}): Promise<RepoRef[]> {
  const archiveList = (options.archiveFolders ?? DEFAULT_ARCHIVE_SEGMENTS)
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
  const cacheKey = `discover:${root}:${archiveList.join('|')}`;

  return cached(cacheKey, DISCOVER_TTL, async () => {
    const dirs: DiscoveredDir[] = [];
    await walk(root, 0, dirs);

    const archiveSegments = new Set(archiveList);
    const repos: RepoRef[] = dirs.map(({ dir, isGit }) => {
      const id = toPosix(path.relative(root, dir));
      const segments = id.split('/');
      const category = segments.length > 1 ? segments[0] : '';
      return {
        id,
        group: category ?? '',
        name: path.basename(dir),
        dir,
        isGit,
        archived: Boolean(category) && archiveSegments.has(category.toLowerCase()),
      };
    });

    repos.sort((a, b) => a.id.localeCompare(b.id));
    return repos;
  });
}

export async function findRepo(root: string, id: string, options: DiscoverOptions = {}): Promise<RepoRef | null> {
  const repos = await discoverRepos(root, options);
  const match = repos.find((repo) => repo.id === id);
  if (match) return match;

  // Ids can arrive with Windows separators or odd casing from URL encoding.
  const normalized = toPosix(id).toLowerCase();
  return repos.find((repo) => repo.id.toLowerCase() === normalized) ?? null;
}
