import path from 'node:path';
import { invalidate } from './lib/cache.js';
import { mapWithConcurrency } from './lib/fs-utils.js';
import { languageForFile } from './lib/languages.js';
import { readBlob, readRaw } from './repo/blob.js';
import { commitDetail, fileCommits, lastCommitsFor, listCommits } from './repo/commits.js';
import { discoverRepos, type DiscoverOptions } from './repo/discovery.js';
import { buildRepoList, type RepoList } from './repo/list.js';
import { getIdentity, gitVersion } from './repo/identity.js';
import {
  listFilesAtRef,
  listTreeAtRef,
  normalizeRef,
  readBlobAtRef,
  readReadmeAtRef,
  WORKTREE,
} from './repo/refs.js';
import { detailFor, refreshSummary, requireRepo, resetSnapshot, snapshotSummaries, summaryFor } from './repo/service.js';
import { pushRepo, type PushResult } from './repo/push.js';
import { listTags, createTag, type TagInfo, type TagResult } from './repo/tags.js';
import { createRepository, type CreateRepoInput, type CreatedRepo } from './repo/create.js';
import { compareRefs, type CompareResult } from './repo/compare.js';
import { commitGraph, type GraphCommit } from './repo/graph.js';
import { searchRepo, type SearchHit, type SearchGroup } from './repo/search.js';
import { addIssueComment, createIssue, listIssues, setIssueState, type Issue } from './repo/issues.js';
import { mergeBranch, type MergeResult } from './repo/merge.js';
import { setCustomDescription } from './repo/description.js';
import { listStars, toggleStar } from './repo/stars.js';
import { blameFile, type BlameLine } from './repo/blame.js';
import { listBranches } from './repo/summary.js';
import { listTree } from './repo/tree.js';
import type { BlobPayload, CommitDetail, CommitSummary, RepoDetail, TreeEntry } from './repo/types.js';

export interface SessionInfo {
  user: { login: string; name: string; email: string };
  gitVersion: string | null;
  root: string;
  rootName: string;
}

export interface RepoStore {
  readonly root: string;
  list(): Promise<RepoList>;
  detail(id: string, branch?: string): Promise<RepoDetail>;
  tree(id: string, path: string, branch?: string): Promise<TreeEntry[]>;
  blob(id: string, path: string, branch?: string): Promise<BlobPayload>;
  raw(id: string, path: string): Promise<{ abs: string; size: number }>;
  commits(id: string, limit?: number, skip?: number, branch?: string): Promise<CommitSummary[]>;
  commit(id: string, sha: string): Promise<CommitDetail>;
  branches(id: string): Promise<string[]>;
  files(id: string, branch?: string): Promise<string[]>;
  fileCommits(id: string, path: string, limit?: number, branch?: string): Promise<CommitSummary[]>;
  lastCommits(id: string, paths: string[], branch?: string): Promise<Record<string, CommitSummary | null>>;
  /** Pushes the current branch (never forced). */
  push(id: string): Promise<PushResult>;
  tags(id: string): Promise<TagInfo[]>;
  createTag(id: string, input: { name: string; message?: string }): Promise<TagResult>;
  createRepo(input: CreateRepoInput): Promise<CreatedRepo>;
  compare(id: string, base: string, head: string): Promise<CompareResult>;
  graph(id: string, limit?: number, branch?: string): Promise<GraphCommit[]>;
  search(id: string, query: string, branch?: string): Promise<SearchHit[]>;
  blame(id: string, path: string, branch?: string): Promise<BlameLine[]>;
  issues(id: string): Promise<Issue[]>;
  createIssue(id: string, input: { title: string; body?: string; labels?: string[]; author: string }): Promise<Issue>;
  setIssueState(id: string, number: number, state: 'open' | 'closed'): Promise<Issue | null>;
  addIssueComment(id: string, number: number, body: string, author: string): Promise<Issue | null>;
  /** Merges a branch into the checked-out branch (never forced). */
  merge(id: string, source: string): Promise<MergeResult>;
  stars(): Promise<string[]>;
  toggleStar(id: string): Promise<boolean>;
  setDescription(id: string, description: string): Promise<string>;
  searchAll(query: string): Promise<SearchGroup[]>;
  session(): Promise<SessionInfo>;
  refresh(): Promise<void>;
}

export function createRepoStore(rootPath: string, options: DiscoverOptions = {}): RepoStore {
  const root = path.resolve(rootPath);
  const signature = `${root}#all#v5#${(options.archiveFolders ?? []).join('|').toLowerCase()}`;

  const listRefs = () => discoverRepos(root, options);
  const ref = (id: string) => requireRepo(root, id, options);

  return {
    root,

    async list() {
      const [user, refs] = await Promise.all([getIdentity(), listRefs()]);
      const repos = await snapshotSummaries(refs, user.login, signature);
      return buildRepoList(repos);
    },

    async detail(id, branch) {
      const repo = await ref(id);
      const resolved = await normalizeRef(repo, branch);
      const user = await getIdentity();

      if (resolved === WORKTREE) return detailFor(repo, user.login);

      const [summary, readme, entries, branches, commits] = await Promise.all([
        summaryFor(repo, user.login),
        readReadmeAtRef(repo, resolved),
        listTreeAtRef(repo, '', resolved),
        listBranches(repo),
        listCommits(repo, 25, 0, resolved),
      ]);

      return { summary, readme, entries, branches, commits };
    },

    async tree(id, relPath, branch) {
      const repo = await ref(id);
      const resolved = await normalizeRef(repo, branch);
      if (resolved === WORKTREE) return listTree(repo, relPath);
      return listTreeAtRef(repo, relPath, resolved);
    },

    async blob(id, relPath, branch) {
      const repo = await ref(id);
      const resolved = await normalizeRef(repo, branch);
      if (resolved === WORKTREE) return readBlob(repo, relPath);

      const blob = await readBlobAtRef(repo, relPath, resolved);
      return {
        path: relPath,
        name: path.basename(relPath),
        language: languageForFile(path.basename(relPath))?.name ?? null,
        size: blob.size,
        text: blob.text,
        binary: blob.binary,
        truncated: blob.truncated,
      };
    },

    async raw(id, relPath) {
      return readRaw(await ref(id), relPath);
    },

    async commits(id, limit = 30, skip = 0, branch) {
      const repo = await ref(id);
      const resolved = await normalizeRef(repo, branch);
      return listCommits(repo, limit, skip, resolved === WORKTREE ? undefined : resolved);
    },

    async commit(id, sha) {
      return commitDetail(await ref(id), sha);
    },

    async branches(id) {
      return listBranches(await ref(id));
    },

    async files(id, branch) {
      const repo = await ref(id);
      const resolved = await normalizeRef(repo, branch);
      return listFilesAtRef(repo, resolved === WORKTREE ? undefined : resolved);
    },

    async fileCommits(id, relPath, limit = 20, branch) {
      const repo = await ref(id);
      const resolved = await normalizeRef(repo, branch);
      return fileCommits(repo, relPath, limit, resolved === WORKTREE ? undefined : resolved);
    },

    async lastCommits(id, paths, branch) {
      const repo = await ref(id);
      const resolved = await normalizeRef(repo, branch);
      return lastCommitsFor(repo, paths, resolved === WORKTREE ? undefined : resolved);
    },

    async push(id) {
      const repo = await ref(id);
      const result = await pushRepo(repo);
      if (result.ok) {
        const user = await getIdentity();
        await refreshSummary(repo, user.login);
      }
      return result;
    },

    async tags(id) {
      return listTags(await ref(id));
    },

    async createTag(id, input) {
      const repo = await ref(id);
      return createTag(repo, input);
    },

    async createRepo(input) {
      const user = await getIdentity();
      const created = await createRepository(root, input, { name: user.name, email: user.email });
      invalidate();
      await resetSnapshot();
      return created;
    },

    async compare(id, base, head) {
      return compareRefs(await ref(id), base, head);
    },

    async graph(id, limit = 80, branch) {
      const repo = await ref(id);
      const resolved = await normalizeRef(repo, branch);
      return commitGraph(repo, limit, resolved === WORKTREE ? undefined : resolved);
    },

    async search(id, query, branch) {
      const repo = await ref(id);
      const resolved = await normalizeRef(repo, branch);
      return searchRepo(repo, query, resolved === WORKTREE ? undefined : resolved);
    },

    async blame(id, relPath, branch) {
      const repo = await ref(id);
      const resolved = await normalizeRef(repo, branch);
      return blameFile(repo, relPath, resolved === WORKTREE ? undefined : resolved);
    },

    async issues(id) {
      const repo = await ref(id);
      return listIssues(repo.id);
    },

    async createIssue(id, input) {
      const repo = await ref(id);
      return createIssue(repo.id, input);
    },

    async setIssueState(id, number, state) {
      const repo = await ref(id);
      return setIssueState(repo.id, number, state);
    },

    async addIssueComment(id, number, body, author) {
      const repo = await ref(id);
      return addIssueComment(repo.id, number, { author, body });
    },

    async merge(id, source) {
      const repo = await ref(id);
      const result = await mergeBranch(repo, source);
      if (result.ok) {
        const user = await getIdentity();
        await refreshSummary(repo, user.login);
      }
      return result;
    },

    async stars() {
      return listStars();
    },

    async toggleStar(id) {
      const repo = await ref(id);
      return toggleStar(repo.id);
    },

    async setDescription(id, description) {
      const repo = await ref(id);
      const saved = await setCustomDescription(repo.id, description);
      const user = await getIdentity();
      await refreshSummary(repo, user.login);
      return saved;
    },

    async searchAll(query) {
      const term = query.trim();
      if (term.length < 2) return [];

      const refs = (await listRefs()).filter((repo) => repo.isGit);
      const results = await mapWithConcurrency(refs, 8, async (repo): Promise<SearchGroup | null> => {
        const hits = await searchRepo(repo, term, undefined, 20);
        return hits.length ? { repoId: repo.id, repoName: repo.name, hits } : null;
      });

      return results
        .filter((item): item is SearchGroup => item !== null)
        .sort((a, b) => b.hits.length - a.hits.length);
    },

    async session() {
      const [user, version] = await Promise.all([getIdentity(), gitVersion()]);
      return { user, gitVersion: version, root, rootName: path.basename(root) };
    },

    async refresh() {
      invalidate();
      await resetSnapshot();
    },
  };
}
