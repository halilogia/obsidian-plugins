import { Icon } from './Icon';
import { commitPath } from '../lib/router';
import { formatDate, timeAgo } from '../lib/format';
import { t } from '../../i18n';
import type { CommitSummary } from '../lib/types';

export function CommitList({
  repoId,
  commits,
  branch,
}: {
  repoId: string;
  commits: CommitSummary[];
  branch?: string | null;
}) {
  if (commits.length === 0) {
    return <div className="empty">{t('commitList.empty')}</div>;
  }

  return (
    <div className="box">
      {commits.map((commit) => (
        <div className="commit-row" key={commit.sha}>
          <span className="commit-row__icon">
            <Icon name="commit" size={16} />
          </span>
          <div className="commit-row__main">
            <a href={`#${commitPath(repoId, commit.sha, branch)}`} className="commit-row__subject">
              {commit.subject || t('common.noMessage')}
            </a>
            <div className="commit-row__meta">
              <span>{commit.author}</span>
              <span>·</span>
              <span title={formatDate(commit.date)}>{timeAgo(commit.date)}</span>
            </div>
          </div>
          <a className="sha" href={`#${commitPath(repoId, commit.sha, branch)}`} title={commit.sha}>
            {commit.shortSha}
          </a>
        </div>
      ))}
    </div>
  );
}
