import { createContext, useContext, useEffect, useState } from 'react';
import type { Route } from './router';
import type { CommitSummary } from './types';
import type {
  BlameLine,
  BlobPayload,
  CommitDetail,
  CompareResult,
  GraphCommit,
  Issue,
  MergeResult,
  RepoDetail,
  RepoListResponse,
  SearchGroup,
  SearchHit,
  Session,
  TagInfo,
  TagResult,
  CreatedRepo,
  TreeResponse,
} from './types';

/** Data surface the UI needs. Browser host talks HTTP, Obsidian host calls the core store directly. */
export interface RepoClient {
  session(): Promise<Session>;
  listRepos(): Promise<RepoListResponse>;
  repo(id: string, branch?: string | null): Promise<RepoDetail>;
  tree(id: string, path: string, branch?: string | null): Promise<TreeResponse>;
  blob(id: string, path: string, branch?: string | null): Promise<BlobPayload>;
  commit(id: string, sha: string): Promise<CommitDetail>;
  refresh(): Promise<void>;
  /** Tracked file paths at a branch (file finder). */
  files(id: string, branch?: string | null): Promise<string[]>;
  /** Commit history for one file. */
  fileCommits(id: string, path: string, limit?: number, branch?: string | null): Promise<CommitSummary[]>;
  /** Last commit per path, for the file table column. */
  lastCommits(id: string, paths: string[], branch?: string | null): Promise<Record<string, CommitSummary | null>>;
  /** Push the current branch of a repository. Desktop host only. */
  push?(id: string): Promise<PushResult>;
  /** Git tags, newest first. */
  tags(id: string): Promise<TagInfo[]>;
  /** Create a lightweight (or annotated) tag. Desktop host only. */
  createTag?(id: string, input: { name: string; message?: string }): Promise<TagResult>;
  /** Scaffold a new repository folder under the root. Desktop host only. */
  createRepo?(input: { name: string; group?: string; description?: string; initGit?: boolean }): Promise<CreatedRepo>;
  /** Read-only diff between two refs. */
  compare(id: string, base: string, head: string): Promise<CompareResult>;
  /** Commit history with parent links. */
  graph(id: string, limit?: number, branch?: string | null): Promise<GraphCommit[]>;
  /** Literal search across tracked files. */
  search(id: string, query: string, branch?: string | null): Promise<SearchHit[]>;
  /** Per-line blame for a file. */
  blame(id: string, path: string, branch?: string | null): Promise<BlameLine[]>;
  /** Local issue tracker (stored in the plugin data directory). */
  issues(id: string): Promise<Issue[]>;
  createIssue(id: string, input: { title: string; body?: string; labels?: string[]; author: string }): Promise<Issue>;
  setIssueState(id: string, number: number, state: 'open' | 'closed'): Promise<Issue | null>;
  addIssueComment(id: string, number: number, body: string, author: string): Promise<Issue | null>;
  /** Merge a branch into the checked-out branch. Desktop host only. */
  merge?(id: string, source: string): Promise<MergeResult>;
  stars(): Promise<string[]>;
  toggleStar(id: string): Promise<boolean>;
  setDescription?(id: string, description: string): Promise<string>;
  openFolder?(id: string): Promise<void>;
  searchAll(query: string): Promise<SearchGroup[]>;
  /** Absolute or app-relative URL for a raw file. Empty string when the host cannot serve one. */
  rawUrl(id: string, path: string): string;
  /** Async data: URL for a repository file (README images, image previews). */
  readAsset?(id: string, path: string): Promise<string | null>;
  /** Opens a repository file with the OS default application. Desktop host only. */
  openExternally?(id: string, path: string): Promise<void>;
  /** Opens AI Kokpit filtered to this repository's messages. Desktop host only. */
  openMessages?(repoName: string): Promise<void>;
}

export interface PushResult {
  ok: boolean;
  message: string;
  branch: string;
  output: string;
}

export interface RouterPort {
  getRoute(): Route;
  navigate(path: string): void;
  subscribe(listener: () => void): () => void;
}

export const ClientContext = createContext<RepoClient | null>(null);
export const RouterContext = createContext<RouterPort | null>(null);

export function useClient(): RepoClient {
  const client = useContext(ClientContext);
  if (!client) throw new Error('RepoClient provider is missing');
  return client;
}

export function useRouter(): RouterPort {
  const router = useContext(RouterContext);
  if (!router) throw new Error('Router provider is missing');
  return router;
}

export function useActiveRoute(router: RouterPort): Route {
  const [route, setRoute] = useState<Route>(() => router.getRoute());

  useEffect(() => {
    const sync = (): void => setRoute(router.getRoute());
    sync();
    return router.subscribe(sync);
  }, [router]);

  return route;
}
