import { t } from '../../../i18n';
import type { RepoSummary } from '../../lib/types';

export const PALETTE_LIMIT = 50;

export interface PaletteEntry {
  key: string;
  kind: 'repo' | 'file';
  id: string;
  path: string;
  label: string;
  detail: string;
  score: number;
}

export type PaletteRow =
  | { type: 'group'; key: string; label: string }
  | { type: 'item'; key: string; item: PaletteEntry; index: number };

function basename(path: string): string {
  const index = path.lastIndexOf('/');
  return index < 0 ? path : path.slice(index + 1);
}

function dirname(path: string): string {
  const index = path.lastIndexOf('/');
  return index <= 0 ? '/' : path.slice(0, index);
}

/** Prefix matches outrank mid-string matches; an exact basename wins. */
function scoreMatch(value: string, needle: string): number {
  if (!needle) return 1;
  const hay = value.toLowerCase();
  const index = hay.indexOf(needle);
  if (index < 0) return 0;

  const base = basename(hay);
  if (base === needle) return 100;
  if (base.startsWith(needle)) return 90;
  if (index === 0) return 70;
  if (hay[index - 1] === '/' || hay[index - 1] === ' ') return 60;
  return 40;
}

const byScore = (a: PaletteEntry, b: PaletteEntry): number =>
  b.score - a.score || a.label.length - b.label.length || a.label.localeCompare(b.label);

const byTieBreaker = (a: PaletteEntry, b: PaletteEntry): number =>
  a.label.length - b.label.length || a.label.localeCompare(b.label);

function topFileHits(files: string[], repoId: string, query: string, limit: number): PaletteEntry[] {
  if (limit <= 0 || files.length === 0) return [];

  if (!query) {
    const entries: PaletteEntry[] = files.map((path) => ({
      key: `file:${path}`,
      kind: 'file',
      id: repoId,
      path,
      label: basename(path),
      detail: dirname(path),
      score: 1,
    }));
    entries.sort(byTieBreaker);
    return entries.slice(0, limit);
  }

  /** Group by the 5 discrete scores so we only sort the top buckets up to limit. */
  const buckets = new Map<number, string[]>([
    [100, []],
    [90, []],
    [70, []],
    [60, []],
    [40, []],
  ]);

  for (const path of files) {
    const score = scoreMatch(path, query);
    if (score === 0) continue;
    buckets.get(score)?.push(path);
  }

  const out: PaletteEntry[] = [];
  for (const score of [100, 90, 70, 60, 40] as const) {
    const paths = buckets.get(score);
    if (!paths || paths.length === 0) continue;
    const entries: PaletteEntry[] = paths.map((path) => ({
      key: `file:${path}`,
      kind: 'file',
      id: repoId,
      path,
      label: basename(path),
      detail: dirname(path),
      score,
    }));
    entries.sort(byTieBreaker);
    for (const entry of entries) {
      out.push(entry);
      if (out.length >= limit) return out;
    }
  }
  return out;
}

export function buildPaletteResults(
  repos: RepoSummary[],
  files: string[],
  repoId: string | null,
  query: string,
): PaletteEntry[] {
  const repoHits: PaletteEntry[] = [];
  for (const repo of repos) {
    const value = scoreMatch(`${repo.id} ${repo.name}`, query);
    if (value === 0) continue;
    repoHits.push({
      key: `repo:${repo.id}`,
      kind: 'repo',
      id: repo.id,
      path: '',
      label: repo.name || repo.id,
      detail: repo.id,
      score: value,
    });
  }
  repoHits.sort(byScore);

  const topRepos = repoHits.slice(0, PALETTE_LIMIT);
  const remaining = PALETTE_LIMIT - topRepos.length;
  const topFiles = repoId && remaining > 0 ? topFileHits(files, repoId, query, remaining) : [];

  return [...topRepos, ...topFiles];
}

export function buildPaletteRows(results: PaletteEntry[]): PaletteRow[] {
  const rows: PaletteRow[] = [];
  let lastKind: PaletteEntry['kind'] | null = null;
  results.forEach((item, index) => {
    if (item.kind !== lastKind) {
      rows.push({
        type: 'group',
        key: `group:${item.kind}`,
        label: item.kind === 'repo' ? t('palette.repos') : t('palette.files'),
      });
      lastKind = item.kind;
    }
    rows.push({ type: 'item', key: item.key, item, index });
  });
  return rows;
}
