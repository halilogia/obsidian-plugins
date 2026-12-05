import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from './Icon';
import { useClient } from '../lib/ports';
import { blobPath, commitPath, treePath } from '../lib/router';
import { formatBytes, formatDate, timeAgo } from '../lib/format';
import { compareNames } from '../lib/sort';
import { t } from '../../i18n';
import type { CommitSummary, TreeEntry } from '../lib/types';

type SortColumn = 'name' | 'size';
type SortDirection = 'asc' | 'desc';

interface Props {
  repoId: string;
  entries: TreeEntry[];
  emptyLabel?: string;
  branch?: string | null;
  /** Shows shimmer rows instead of the empty state while the tree is being read. */
  loading?: boolean;
  isGit?: boolean;
  lastCommit?: CommitSummary | null;
}

interface CommitState {
  data: Record<string, CommitSummary | null>;
  failed: boolean;
}

interface FileRowProps {
  repoId: string;
  entry: TreeEntry;
  branch?: string | null;
  isGit: boolean;
  known: boolean;
  summary: CommitSummary | null;
  commitsFailed: boolean;
  hasOpenExternally: boolean;
  onOpenExternally: (relPath: string) => void;
}

const FileRow = memo(function FileRow({
  repoId,
  entry,
  branch,
  isGit,
  known,
  summary,
  commitsFailed,
  hasOpenExternally,
  onOpenExternally,
}: FileRowProps) {
  const isDir = entry.type === 'dir';
  const targetHref = `#${isDir ? treePath(repoId, entry.path, branch) : blobPath(repoId, entry.path, branch)}`;

  return (
    <li className={`file-row ${isGit ? '' : 'file-row--unversioned'}`}>
      <div className="file-row__name">
        <span className={`file-icon ${isDir ? 'file-icon--dir' : 'file-icon--file'}`}>
          <Icon name={isDir ? 'folder' : 'file'} size={16} />
        </span>
        <a className="file-name" title={entry.name} href={targetHref}>
          <span className="file-name__text">{entry.name}</span>
        </a>
      </div>

      {isGit ? (
        <div className="file-row__commit">
          {!known ? (
            commitsFailed ? null : (
              <span className="file-commit__skeleton" aria-hidden="true">
                …
              </span>
            )
          ) : summary ? (
            <a
              className="file-row__commit-link"
              href={`#${commitPath(repoId, summary.sha, branch)}`}
              title={`${summary.shortSha} · ${summary.author}: ${summary.subject}`}
            >
              {summary.subject || summary.shortSha}
            </a>
          ) : null}
        </div>
      ) : null}

      <div className="file-row__right">
        <span className="file-row__size">{!isDir ? formatBytes(entry.size) : ''}</span>
        {isGit ? (
          <time
            className="file-row__time"
            dateTime={summary?.date}
            title={summary ? formatDate(summary.date) : undefined}
          >
            {summary ? timeAgo(summary.date) : ''}
          </time>
        ) : null}
        <span className="file-row-actions">
          <button
            type="button"
            className="file-row-action"
            title={t('common.copy')}
            aria-label={t('common.copy')}
            onClick={() => void navigator.clipboard?.writeText(entry.path)}
          >
            <Icon name="copy" size={12} />
          </button>
          {!isDir && hasOpenExternally ? (
            <button
              type="button"
              className="file-row-action"
              title={t('file.openExternal')}
              aria-label={t('file.openExternal')}
              onClick={() => onOpenExternally(entry.path)}
            >
              <Icon name="external" size={12} />
            </button>
          ) : null}
        </span>
      </div>
    </li>
  );
});

export const FileTable = memo(function FileTable({
  repoId,
  entries,
  emptyLabel,
  branch,
  loading = false,
  isGit = true,
  lastCommit = null,
}: Props) {
  const client = useClient();
  const [sort, setSort] = useState<{ column: SortColumn; direction: SortDirection }>({
    column: 'name',
    direction: 'asc',
  });
  const [commits, setCommits] = useState<CommitState>({ data: {}, failed: false });
  const cacheRef = useRef<{ scope: string; data: Record<string, CommitSummary | null> }>({
    scope: '',
    data: {},
  });

  const sorted = useMemo(() => {
    const list = [...entries];

    list.sort((a, b) => {
      if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;

      let result = 0;
      if (sort.column === 'name') result = compareNames(a.name, b.name);
      else result = a.size - b.size;

      if (result === 0) result = compareNames(a.name, b.name);
      return sort.direction === 'asc' ? result : -result;
    });

    return list;
  }, [entries, sort]);

  const entryPaths = useMemo(
    () => (isGit ? entries.map((entry) => entry.path) : []),
    [entries, isGit],
  );
  /** Stable dependency: same paths => no refetch, even when the entries array identity changes. */
  const pathsKey = entryPaths.join('\u0000');

  useEffect(() => {
    if (!isGit || entryPaths.length === 0) {
      setCommits({ data: {}, failed: false });
      return;
    }

    const scope = `${repoId}\u0000${branch ?? ''}`;
    const cached = cacheRef.current.scope === scope ? cacheRef.current.data : {};
    const missing = entryPaths.filter((path) => !(path in cached));

    if (missing.length === 0) {
      setCommits({ data: cached, failed: false });
      return;
    }

    setCommits({ data: cached, failed: false });
    let cancelled = false;

    void client
      .lastCommits(repoId, missing, branch)
      .then((fresh) => {
        if (cancelled) return;
        const merged = { ...cached, ...fresh };
        cacheRef.current = { scope, data: merged };
        setCommits({ data: merged, failed: false });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        console.warn('[gravityhub] file table last commits failed:', error);
        setCommits({ data: cached, failed: true });
      });

    return () => {
      cancelled = true;
    };
    // pathsKey stands in for entryPaths; it changes only when the path set changes.
  }, [client, repoId, branch, isGit, pathsKey]);

  const toggle = useCallback((column: SortColumn): void => {
    setSort((current) =>
      current.column === column
        ? { column, direction: current.direction === 'asc' ? 'desc' : 'asc' }
        : { column, direction: 'asc' },
    );
  }, []);

  const hasOpenExternally = Boolean(client.openExternally);
  const handleOpenExternally = useCallback(
    (relPath: string): void => {
      void client.openExternally?.(repoId, relPath);
    },
    [client, repoId],
  );

  if (entries.length === 0) {
    if (loading) {
      return (
        <div className="file-table-wrap" role="status" aria-label={t('fileTable.loading')}>
          {Array.from({ length: 4 }).map((_, index) => (
            <div className="file-row-skeleton" key={index} />
          ))}
        </div>
      );
    }
    return <div className="empty">{emptyLabel ?? t('fileTable.empty')}</div>;
  }

  const sortArrow = (col: SortColumn): string =>
    sort.column === col ? (sort.direction === 'asc' ? ' ▲' : ' ▼') : '';

  return (
    <div className="file-table-wrap">
      <div className="file-list-head">
        {isGit && lastCommit ? (
          <div className="file-list-head__commit">
            <span className="file-list-head__author">{lastCommit.author}</span>
            <a
              className="file-list-head__subject"
              href={`#${commitPath(repoId, lastCommit.sha, branch)}`}
              title={lastCommit.subject}
            >
              {lastCommit.subject || t('common.noMessage')}
            </a>
            <a
              className="file-commit__sha"
              href={`#${commitPath(repoId, lastCommit.sha, branch)}`}
            >
              {lastCommit.shortSha}
            </a>
            <time className="file-commit__time" dateTime={lastCommit.date} title={formatDate(lastCommit.date)}>
              {timeAgo(lastCommit.date)}
            </time>
          </div>
        ) : (
          <span className="muted" style={{ fontSize: 12 }}>
            {t('fileTable.name')}
          </span>
        )}

        <div className="file-list-head__sorts">
          <button
            type="button"
            className={`file-sort-btn ${sort.column === 'name' ? 'file-sort-btn--active' : ''}`}
            onClick={() => toggle('name')}
          >
            {t('fileTable.name')}
            {sortArrow('name')}
          </button>
          <button
            type="button"
            className={`file-sort-btn ${sort.column === 'size' ? 'file-sort-btn--active' : ''}`}
            onClick={() => toggle('size')}
          >
            {t('fileTable.size')}
            {sortArrow('size')}
          </button>
        </div>
      </div>

      <ul className="file-list" role="list">
        {sorted.map((entry) => {
          const known = isGit && entry.path in commits.data;
          const summary = known ? (commits.data[entry.path] ?? null) : null;

          return (
            <FileRow
              key={entry.path}
              repoId={repoId}
              entry={entry}
              branch={branch}
              isGit={isGit}
              known={known}
              summary={summary}
              commitsFailed={commits.failed}
              hasOpenExternally={hasOpenExternally}
              onOpenExternally={handleOpenExternally}
            />
          );
        })}
      </ul>
    </div>
  );
});
