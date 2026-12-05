import * as fs from "node:fs/promises";
import * as path from "node:path";
import * as os from "node:os";
import { execFile } from "node:child_process";

export interface RepoDayCount {
  name: string;
  count: number;
}

export interface CommitStats {
  daily: Map<string, number>;
  dailyRepos: Map<string, RepoDayCount[]>;
  totalYear: number;
  repoCount: number;
  activeDays: number;
  avgPerActiveDay: number;
  todayCount: number;
  peakDate: string;
  peakCount: number;
  updatedAt: number;
}

const SKIP_DIRS = new Set([
  "node_modules",
  ".git",
  "archives",
  "archive",
  "arsiv",
  "arşiv",
  "dist",
  "build",
  ".next",
  ".nuxt",
  ".venv",
  "venv",
  "target",
  "__pycache__"
]);

const CACHE_TTL_MS = 120_000;
const MAX_DEPTH = 4;
const CONCURRENCY = 10;

let cachedStats: CommitStats | null = null;
let inFlight: Promise<CommitStats> | null = null;

export function getLocalIsoDate(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function resolveGitRoot(): string {
  if (process.env.GRAVITYHUB_ROOT) {
    return path.resolve(process.env.GRAVITYHUB_ROOT);
  }
  return path.join(os.homedir(), "Desktop", "GitHub");
}

async function findGitRepos(dir: string, depth: number, out: string[]): Promise<void> {
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }

  if (entries.some((e) => e.name === ".git")) {
    out.push(dir);
    return;
  }
  if (depth >= MAX_DEPTH) return;

  const subdirs: string[] = [];
  for (const e of entries) {
    if (!e.isDirectory()) continue;
    if (e.name.startsWith(".")) continue;
    if (SKIP_DIRS.has(e.name.toLowerCase())) continue;
    subdirs.push(path.join(dir, e.name));
  }

  await Promise.all(subdirs.map((sub) => findGitRepos(sub, depth + 1, out)));
}

function readRepoCommitDates(repoPath: string): Promise<string[]> {
  return new Promise((resolve) => {
    execFile(
      "git",
      ["-C", repoPath, "log", "--no-merges", "--since=365 days ago", "--format=%ad", "--date=short"],
      { timeout: 5000, maxBuffer: 2 * 1024 * 1024, windowsHide: true },
      (err, stdout) => {
        if (err || !stdout) {
          resolve([]);
          return;
        }
        const dates = stdout
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter((l) => /^\d{4}-\d{2}-\d{2}$/.test(l));
        resolve(dates);
      }
    );
  });
}

async function scanCommits(): Promise<CommitStats> {
  const root = resolveGitRoot();
  const repos: string[] = [];
  await findGitRepos(root, 0, repos);

  const daily = new Map<string, number>();
  const repoBreakdown = new Map<string, Map<string, number>>();
  let totalYear = 0;

  let cursor = 0;
  async function worker(): Promise<void> {
    while (cursor < repos.length) {
      const idx = cursor++;
      const repoPath = repos[idx];
      const repoName = path.basename(repoPath);
      const dates = await readRepoCommitDates(repoPath);
      for (const date of dates) {
        totalYear += 1;
        daily.set(date, (daily.get(date) || 0) + 1);
        let rMap = repoBreakdown.get(date);
        if (!rMap) {
          rMap = new Map<string, number>();
          repoBreakdown.set(date, rMap);
        }
        rMap.set(repoName, (rMap.get(repoName) || 0) + 1);
      }
    }
  }

  const workers = Array.from({ length: Math.min(CONCURRENCY, Math.max(1, repos.length)) }, () => worker());
  await Promise.all(workers);

  const dailyRepos = new Map<string, RepoDayCount[]>();
  for (const [date, rMap] of repoBreakdown.entries()) {
    const sorted = Array.from(rMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
    dailyRepos.set(date, sorted);
  }

  const todayStr = getLocalIsoDate();
  const todayCount = daily.get(todayStr) || 0;
  const activeDays = daily.size;
  const avgPerActiveDay = activeDays > 0 ? totalYear / activeDays : 0;

  let peakDate = "-";
  let peakCount = 0;
  for (const [date, count] of daily.entries()) {
    if (count > peakCount || (count === peakCount && date > peakDate)) {
      peakCount = count;
      peakDate = date;
    }
  }

  const stats: CommitStats = {
    daily,
    dailyRepos,
    totalYear,
    repoCount: repos.length,
    activeDays,
    avgPerActiveDay,
    todayCount,
    peakDate,
    peakCount,
    updatedAt: Date.now()
  };

  cachedStats = stats;
  return stats;
}

export async function getCommitStats(force: boolean = false): Promise<CommitStats> {
  if (!force && cachedStats && Date.now() - cachedStats.updatedAt < CACHE_TTL_MS) {
    return cachedStats;
  }
  if (inFlight) return inFlight;
  inFlight = scanCommits().finally(() => {
    inFlight = null;
  });
  return inFlight;
}
