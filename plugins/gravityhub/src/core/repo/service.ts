import { cached, invalidate } from '../lib/cache.js';
import { notFound } from '../errors.js';
import { mapWithConcurrency } from '../lib/fs-utils.js';
import { readJsonFile, writeJsonFile } from '../lib/snapshot.js';
import { readReadme } from './description.js';
import { findRepo, type DiscoverOptions } from './discovery.js';
import { listBranches, buildSummary } from './summary.js';
import { listCommits } from './commits.js';
import { listTree } from './tree.js';
import type { RepoDetail, RepoRef, RepoSummary } from './types.js';

const SUMMARY_TTL = 5 * 60_000;
const DETAIL_TTL = 30_000;
const SNAPSHOT_FRESH_MS = 5 * 60_000;
const SNAPSHOT_STALE_MS = 24 * 60 * 60_000;
const SNAPSHOT_NAME = 'repos-snapshot.json';

interface Snapshot {
  savedAt: number;
  root: string;
  summaries: RepoSummary[];
}

let snapshot: Snapshot | null | undefined;
let loading: Promise<void> | null = null;
let revalidating = false;

export async function summaryFor(ref: RepoRef, owner: string): Promise<RepoSummary> {
  return cached(`summary:${ref.id}`, SUMMARY_TTL, () => buildSummary(ref, owner));
}

export async function detailFor(ref: RepoRef, owner: string, branch?: string): Promise<RepoDetail> {
  const key = `detail:${ref.id}:${branch ?? 'worktree'}`;
  return cached(key, DETAIL_TTL, async () => {
    const [summary, readme, entries, branches, commits] = await Promise.all([
      summaryFor(ref, owner),
      readReadme(ref.dir),
      listTree(ref, ''),
      listBranches(ref),
      listCommits(ref, 25, 0, branch),
    ]);
    return { summary, readme, entries, branches, commits };
  });
}

async function rebuild(refs: RepoRef[], owner: string, root: string): Promise<void> {
  const results = await mapWithConcurrency(refs, 12, async (ref) => {
    try {
      return await summaryFor(ref, owner);
    } catch {
      return null;
    }
  });

  const summaries = results.filter((item): item is RepoSummary => item !== null);
  summaries.sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''));
  snapshot = { savedAt: Date.now(), root, summaries };
  await writeJsonFile(SNAPSHOT_NAME, snapshot);
}

async function ensureLoaded(root: string): Promise<void> {
  if (snapshot !== undefined) return;
  if (loading) {
    await loading;
    return;
  }

  loading = (async () => {
    const stored = await readJsonFile<Snapshot>(SNAPSHOT_NAME);
    if (stored && stored.root === root && Array.isArray(stored.summaries)) {
      snapshot = stored;
    } else {
      snapshot = null;
    }
    loading = null;
  })();

  await loading;
}

/**
 * Returns the repository list. A stale snapshot is served immediately while a
 * background rebuild refreshes it (stale-while-revalidate), so the UI never waits
 * for the ~100 git inspections.
 */
export async function snapshotSummaries(refs: RepoRef[], owner: string, root: string): Promise<RepoSummary[]> {
  await ensureLoaded(root);

  const age = snapshot ? Date.now() - snapshot.savedAt : Number.POSITIVE_INFINITY;

  if (snapshot && age < SNAPSHOT_FRESH_MS) return snapshot.summaries;

  if (snapshot && age < SNAPSHOT_STALE_MS) {
    if (!revalidating) {
      revalidating = true;
      void rebuild(refs, owner, root)
        .catch((error: unknown) => console.error('[gravityhub] snapshot refresh failed', error))
        .finally(() => {
          revalidating = false;
        });
    }
    return snapshot.summaries;
  }

  if (!loading) {
    loading = rebuild(refs, owner, root).finally(() => {
      loading = null;
      revalidating = false;
    });
  }
  await loading;
  return snapshot?.summaries ?? [];
}

/** Rebuilds one repository summary after a write action and merges it into the snapshot. */
export async function refreshSummary(ref: RepoRef, owner: string): Promise<RepoSummary> {
  invalidate(`summary:${ref.id}`);
  invalidate(`detail:${ref.id}`);
  invalidate(`lastCommits:${ref.id}`);

  const summary = await summaryFor(ref, owner);
  if (snapshot) {
    snapshot = {
      ...snapshot,
      savedAt: Date.now(),
      summaries: snapshot.summaries.map((item) => (item.id === summary.id ? summary : item)),
    };
    await writeJsonFile(SNAPSHOT_NAME, snapshot);
  }

  return summary;
}

export async function resetSnapshot(): Promise<void> {  snapshot = null;
  revalidating = false;
  await writeJsonFile(SNAPSHOT_NAME, { savedAt: 0, root: '', summaries: [] });
}

export async function requireRepo(root: string, id: string, options: DiscoverOptions = {}): Promise<RepoRef> {
  if (!id) throw notFound('repository id is required');
  const ref = await findRepo(root, id, options);
  if (!ref) throw notFound(`repository not found: ${id}`);
  return ref;
}

