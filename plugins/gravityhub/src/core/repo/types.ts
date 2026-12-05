export interface RepoRef {
  /** POSIX path relative to the repository root, e.g. "apps/GravityGuard". */
  id: string;
  /** First folder segment under the root ("apps", "games"), empty when the repo sits at the root. */
  group: string;
  name: string;
  dir: string;
  isGit: boolean;
  /** True when the repo lives under an archive folder (Archives, Archive, Arşiv). */
  archived: boolean;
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

export interface TreeEntry {
  name: string;
  path: string;
  type: 'file' | 'dir';
  size: number;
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

export interface RepoDetail {
  summary: RepoSummary;
  readme: { name: string; markdown: string } | null;
  entries: TreeEntry[];
  branches: string[];
  commits: CommitSummary[];
}
