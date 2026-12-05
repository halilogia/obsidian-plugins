import { memo, useEffect, useState, type MouseEvent } from 'react';
import { Icon } from './Icon';
import { repoPath } from '../lib/router';
import { formatNumber, timeAgo } from '../lib/format';
import { useClient } from '../lib/ports';
import { t } from '../../i18n';
import type { RepoSummary } from '../lib/types';

export interface RepoRowProps {
  repo: RepoSummary;
  starred?: boolean;
  onStarredChange?: (id: string, starred: boolean) => void;
}

export const RepoRow = memo(function RepoRow({ repo, starred = false, onStarredChange }: RepoRowProps) {
  const client = useClient();
  const [isStarred, setIsStarred] = useState(starred);

  useEffect(() => {
    setIsStarred(starred);
  }, [starred]);

  const primary = repo.languages[0];

  const toggleStar = async (event: MouseEvent<HTMLButtonElement>): Promise<void> => {
    event.preventDefault();
    event.stopPropagation();
    const next = !isStarred;
    setIsStarred(next);
    try {
      const confirmed = await client.toggleStar(repo.id);
      setIsStarred(confirmed);
      onStarredChange?.(repo.id, confirmed);
    } catch (cause) {
      setIsStarred(!next);
      console.warn(`toggleStar failed for ${repo.id}`, cause);
    }
  };

  return (
    <article className="repo-row">
      <span className="repo-row__icon">
        <Icon name="repo" size={16} />
      </span>
      <div className="repo-row__main">
        <div className="repo-row__title">
          <a className="repo-row__name" href={`#${repoPath(repo.id)}`}>
            {repo.name}
          </a>
          {!repo.isGit ? <span className="pill pill--unversioned">{t('common.unversioned')}</span> : null}
          {repo.isGit && !repo.remote ? (
            <span className="pill" title={t('home.filter.noRemote.title')}>
              {t('repoRow.noRemote')}
            </span>
          ) : null}
          {repo.dirty ? (
            <span
              className="pill pill--dirty"
              title={t('repoRow.changedTitle', { count: formatNumber(repo.changedFiles) })}
            >
              {t('repo.changes', { count: formatNumber(repo.changedFiles) })}
            </span>
          ) : null}
          {repo.group ? <span className="pill pill--muted">{repo.group}</span> : null}
          {repo.archived ? <span className="pill pill--archive">{t('common.archived')}</span> : null}
          {repo.ahead > 0 ? (
            <span className="pill" title={t('repoRow.aheadTitle', { count: formatNumber(repo.ahead) })}>
              {t('repoRow.ahead', { count: formatNumber(repo.ahead) })}
            </span>
          ) : null}
        </div>

        {repo.description ? <p className="repo-row__desc">{repo.description}</p> : null}

        <div className="repo-row__meta">
          {primary ? (
            <span className="meta-item">
              <span className="language-dot" style={{ background: primary.color }} />
              {primary.name}
            </span>
          ) : null}
          <span className="meta-item">
            <Icon name="file" size={14} />
            {t('repo.filesCount', { count: formatNumber(repo.fileCount) })}
          </span>
          {repo.isGit ? (
            <span className="meta-item">
              <Icon name="commit" size={14} />
              {t('repoRow.commits', { count: formatNumber(repo.commitCount) })}
            </span>
          ) : null}
          {repo.branch ? (
            <span className="meta-item">
              <Icon name="branch" size={14} />
              {repo.branch}
            </span>
          ) : null}
          {repo.pushCount > 0 ? (
            <span className="meta-item" title={t('repoRow.pushTitle', { count: formatNumber(repo.pushCount) })}>
              {t('repoRow.pushes', { count: formatNumber(repo.pushCount) })}
            </span>
          ) : null}
          <span className="meta-item">
            <Icon name="clock" size={14} />
            {timeAgo(repo.updatedAt)}
          </span>
        </div>
      </div>
      <div className="repo-row__actions">
        {client.openMessages ? (
          <button
            type="button"
            className="btn btn--sm repo-row__msg-btn"
            title={t('repo.openMessagesTitle')}
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              void client.openMessages?.(repo.name);
            }}
          >
            <Icon name="comment" size={14} />
            {t('repo.openMessages')}
          </button>
        ) : null}
        <button
          type="button"
          className="star-btn"
          aria-pressed={isStarred}
          aria-label={isStarred ? t('stars.unstar') : t('stars.star')}
          title={isStarred ? t('stars.unstar') : t('stars.star')}
          onClick={(event) => void toggleStar(event)}
        >
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">
            <path
              d="M8 1.9l1.85 3.8 4.15.6-3 2.95.7 4.15L8 11.45 4.3 13.4l.7-4.15-3-2.95 4.15-.6z"
              fill={isStarred ? 'currentColor' : 'none'}
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </div>
    </article>
  );
});
