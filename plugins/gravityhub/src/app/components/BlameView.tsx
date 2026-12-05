import { memo, useEffect, useMemo, useState } from 'react';
import { t } from '../../i18n';
import { formatDate, timeAgo } from '../lib/format';
import { useClient, useRouter } from '../lib/ports';
import { commitPath } from '../lib/router';
import type { BlameLine } from '../lib/types';

interface BlameViewProps {
  repoId: string;
  path: string;
  branch: string | null;
}

/** One rendered row plus the commit run it belongs to, so neighbouring lines of the same commit share a tint. */
interface BlameRow {
  line: BlameLine;
  group: number;
}

export const BlameView = memo(function BlameView({ repoId, path, branch }: BlameViewProps) {
  const client = useClient();
  const router = useRouter();
  const [lines, setLines] = useState<BlameLine[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    client
      .blame(repoId, path, branch)
      .then((value) => {
        if (cancelled) return;
        setLines(value);
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setLines(null);
        setError(cause instanceof Error ? cause.message : '');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [client, repoId, path, branch]);

  const rows = useMemo<BlameRow[]>(() => {
    if (!lines) return [];
    let group = -1;
    let previous: string | null = null;

    return lines.map((line) => {
      if (line.sha !== previous) {
        group += 1;
        previous = line.sha;
      }
      return { line, group };
    });
  }, [lines]);

  const openCommit = (sha: string): void => {
    router.navigate(commitPath(repoId, sha, branch));
  };

  /** Row clicks navigate, but a text selection must stay selectable. */
  const handleRowClick = (sha: string): void => {
    if (window.getSelection()?.toString().trim()) return;
    openCommit(sha);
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

  if (rows.length === 0) {
    return <div className="empty">{t('blame.noChanges')}</div>;
  }

  return (
    <div className="blame-view">
      <table className="blame-table">
        <tbody>
          {rows.map(({ line, group }) => (
            <tr
              key={`${line.line}:${line.sha}`}
              className={group % 2 === 0 ? 'blame-row' : 'blame-row blame-row--alt'}
              onClick={() => handleRowClick(line.sha)}
            >
              <td className="blame-ln">{line.line}</td>
              <td className="blame-sha">
                <a
                  className="blame-sha__link"
                  href={`#${commitPath(repoId, line.sha, branch)}`}
                  title={line.sha}
                  onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    openCommit(line.sha);
                  }}
                >
                  {line.shortSha}
                </a>
              </td>
              <td className="blame-author">
                <span className="blame-author__name" title={line.author}>
                  {line.author}
                </span>
              </td>
              <td className="blame-date">
                <span title={formatDate(line.date)}>{timeAgo(line.date)}</span>
              </td>
              <td className="blame-code">{line.content || ' '}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
});
