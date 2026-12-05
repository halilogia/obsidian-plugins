import { t } from '../../../i18n';
import { timeAgo } from '../../lib/format';
import type { Issue } from '../../lib/types';

interface Props {
  loading: boolean;
  issues: Issue[];
  selected: number | null;
  onToggleSelected: (issueNumber: number) => void;
}

export function IssueList({ loading, issues, selected, onToggleSelected }: Props) {
  if (loading) {
    return (
      <div className="issues-skeleton" aria-busy="true">
        <div className="skeleton" />
        <div className="skeleton" />
        <div className="skeleton" />
      </div>
    );
  }

  if (issues.length === 0) {
    return <div className="empty">{t('issues.empty')}</div>;
  }

  return (
    <ul className="issues-list">
      {issues.map((issue) => (
        <li key={issue.id}>
          <button
            type="button"
            className={issue.number === selected ? 'issues-row issues-row--active' : 'issues-row'}
            aria-expanded={issue.number === selected}
            onClick={() => onToggleSelected(issue.number)}
          >
            <span className={`issues-row__dot issues-row__dot--${issue.state}`} aria-hidden="true" />
            <span className="issues-row__number">#{issue.number}</span>
            <span className="issues-row__main">
              <span className="issues-row__title">{issue.title}</span>
              <span className="issues-row__meta">
                <span className={`issues-state issues-state--${issue.state}`}>
                  {issue.state === 'open' ? t('issues.open') : t('issues.closed')}
                </span>
                {issue.labels.map((label) => (
                  <span className="issues-label" key={label}>
                    {label}
                  </span>
                ))}
                <span title={issue.updatedAt}>{timeAgo(issue.updatedAt)}</span>
                {issue.comments.length > 0 && (
                  <span>
                    {issue.comments.length} · {t('issues.comments')}
                  </span>
                )}
              </span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
