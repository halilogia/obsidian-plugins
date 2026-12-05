export interface SessionUser {
  login: string;
  name: string;
  email: string;
}

export interface Session {
  user: SessionUser;
  gitVersion: string | null;
  root: string;
  rootName: string;
}

export interface CommitSummary {
  sha: string;
  shortSha: string;
  author: string;
  date: string;
  subject: string;
}

export interface LanguageStat {
  name: string;
  color: string;
  files: number;
  percent: number;
}

export interface RepoSummary {
  id: string;
  group: string;
  name: string;
  owner: string;
  description: string;
  isGit: boolean;
  archived: boolean;
  branch: string | null;
  remote: string | null;
  upstream: string | null;
  ahead: number;
  behind: number;
  pushCount: number;
  lastPush: string | null;
  dirty: boolean;
  changedFiles: number;
  fileCount: number;
  commitCount: number;
  lastCommit: CommitSummary | null;
  updatedAt: string | null;
  languages: LanguageStat[];
  path: string;
}

export interface RepoListResponse {
  repos: RepoSummary[];
  groups: { name: string; count: number }[];
  totals: {
    repos: number;
    gitRepos: number;
    dirty: number;
    archived: number;
    files: number;
    commits: number;
    pushes: number;
    unpushed: number;
  };
}

export interface TreeEntry {
  name: string;
  path: string;
  type: 'file' | 'dir';
  size: number;
}

export interface RepoDetail {
  summary: RepoSummary;
  readme: { name: string; markdown: string } | null;
  entries: TreeEntry[];
  branches: string[];
  commits: CommitSummary[];
}

export interface TreeResponse {
  path: string;
  entries: TreeEntry[];
}

export interface BlobPayload {
  path: string;
  name: string;
  language: string | null;
  size: number;
  text: string | null;
  binary: boolean;
  truncated: boolean;
}

export interface DiffFile {
  path: string;
  additions: number;
  deletions: number;
  binary: boolean;
  patch: string;
  truncated: boolean;
}

export interface CommitDetail {
  sha: string;
  shortSha: string;
  author: string;
  authorEmail: string;
  date: string;
  subject: string;
  body: string;
  parents: string[];
  files: DiffFile[];
  additions: number;
  deletions: number;
}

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

export interface TagInfo {
  name: string;
  shortSha: string;
  date: string;
  subject: string;
}

export interface CompareFile {
  path: string;
  additions: number;
  deletions: number;
  patch: string;
  binary: boolean;
}

export interface CompareResult {
  base: string;
  head: string;
  commits: CommitSummary[];
  files: CompareFile[];
  additions: number;
  deletions: number;
}

export interface GraphCommit {
  sha: string;
  shortSha: string;
  parents: string[];
  author: string;
  date: string;
  subject: string;
}

export interface SearchHit {
  path: string;
  line: number;
  text: string;
}

export interface BlameLine {
  line: number;
  sha: string;
  shortSha: string;
  author: string;
  date: string;
  content: string;
}

export interface MergeResult {
  ok: boolean;
  message: string;
  output: string;
  conflicts: string[];
}

export interface SearchGroup {
  repoId: string;
  repoName: string;
  hits: SearchHit[];
}

export interface TagResult {
  ok: boolean;
  name: string;
  output: string;
}

export interface CreatedRepo {
  id: string;
  path: string;
  gitInit: boolean;
}
