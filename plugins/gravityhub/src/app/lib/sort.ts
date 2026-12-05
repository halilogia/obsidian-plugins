import type { RepoSummary } from './types';

export type RepoSortKey = 'updated' | 'name' | 'commits' | 'files' | 'pushes';

/** Labels are i18n keys; the selecting component resolves them at render time. */
export const REPO_SORT_OPTIONS: { key: RepoSortKey; labelKey: string }[] = [
  { key: 'updated', labelKey: 'sort.updated' },
  { key: 'name', labelKey: 'sort.name' },
  { key: 'commits', labelKey: 'sort.commits' },
  { key: 'files', labelKey: 'sort.files' },
  { key: 'pushes', labelKey: 'sort.pushes' },
];

const trCollator = new Intl.Collator('tr');

export const compareNames = (a: string, b: string): number => trCollator.compare(a, b);

/** Single sorting rule shared by the repository list and the profile page. */
export function sortRepos(repos: RepoSummary[], key: RepoSortKey): RepoSummary[] {
  const sorted = [...repos];

  sorted.sort((a, b) => {
    if (key === 'name') return trCollator.compare(a.name, b.name);
    if (key === 'commits') return b.commitCount - a.commitCount;
    if (key === 'files') return b.fileCount - a.fileCount;
    if (key === 'pushes') return b.pushCount - a.pushCount;
    return (b.updatedAt ?? '').localeCompare(a.updatedAt ?? '');
  });

  return sorted;
}
