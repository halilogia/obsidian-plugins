import { memo, useEffect, useState } from 'react';
import { Icon } from './Icon';
import { t } from '../../i18n';
import { formatDate, timeAgo } from '../lib/format';
import { useClient, useRouter } from '../lib/ports';
import { commitPath } from '../lib/router';
import type { CommitSummary } from '../lib/types';

interface FileHistoryProps {
  repoId: string;
  path: string;
  branch: string | null;
  limit?: number;
}

const DEFAULT_LIMIT = 50;

export const FileHistory = memo(function FileHistory({
  repoId,
  path,
  branch,
  limit = DEFAULT_LIMIT,
}: FileHistoryProps) {
  const client = useClient();
  const router = useRouter();
  const [commits, setCommits] = useState<CommitSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    client
      .fileCommits(repoId, path, limit, branch)
      .then((value) => {
        if (cancelled) return;
        setCommits(value);
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setCommits(null);
        setError(cause instanceof Error ? cause.message : '');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [client, repoId, path, limit, branch]);

  const openCommit = (sha: string): void => {
    router.navigate(commitPath(repoId, sha, branch));
  };

  if (error) {
    return (
      <div className="error-box" role="alert" title={error || undefined}>
        {t('panel.error')}
      </div>
    );
  }

  if (loading) {
    return <div className="empty">{t('panel.loading')}</div>;
  }

  if (!commits || commits.length === 0) {
    return <div className="empty">{t('history.empty')}</div>;
  }

  return (
    <div className="history-view">
      {commits.map((commit) => (
        <a
          className="history-row"
          key={commit.sha}
          href={`#${commitPath(repoId, commit.sha, branch)}`}
          onClick={(event) => {
            event.preventDefault();
            openCommit(commit.sha);
          }}
        >
          <span className="history-row__icon">
            <Icon name="commit" size={16} />
          </span>
          <span className="history-row__main">
            <span className="history-row__subject">{commit.subject}</span>
            <span className="history-row__meta">
              <span>{commit.author}</span>
              <span>·</span>
              <span title={formatDate(commit.date)}>{timeAgo(commit.date)}</span>
            </span>
          </span>
          <span className="history-row__sha">{commit.shortSha}</span>
        </a>
      ))}
    </div>
  );
});
