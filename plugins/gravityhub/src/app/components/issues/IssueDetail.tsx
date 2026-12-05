import { useState, type FormEvent } from 'react';
import { t } from '../../../i18n';
import { timeAgo } from '../../lib/format';
import type { Issue } from '../../lib/types';
import { Icon } from '../Icon';

interface Props {
  issue: Issue;
  busy: boolean;
  onClose: () => void;
  onToggleState: (issue: Issue) => Promise<void>;
  onAddComment: (issueNumber: number, body: string) => Promise<boolean>;
}

export function IssueDetail({ issue, busy, onClose, onToggleState, onAddComment }: Props) {
  const [comment, setComment] = useState('');

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const added = await onAddComment(issue.number, comment);
    if (added) setComment('');
  };

  return (
    <section className="issues-detail" aria-busy={busy}>
      <header className="issues-detail__head">
        <div className="issues-detail__heading">
          <button
            type="button"
            className="btn btn--sm issues-detail__back"
            aria-label={t('issues.title')}
            title={t('issues.title')}
            onClick={onClose}
          >
            <Icon name="arrowLeft" size={14} />
          </button>
          <span className="issues-detail__number">#{issue.number}</span>
          <h3 className="issues-detail__title">{issue.title}</h3>
        </div>
        <button type="button" className="btn btn--sm" disabled={busy} onClick={() => void onToggleState(issue)}>
          {issue.state === 'open' ? t('issues.close') : t('issues.reopen')}
        </button>
      </header>

      <div className="issues-detail__meta">
        <span className={`issues-state issues-state--${issue.state}`}>
          {issue.state === 'open' ? t('issues.open') : t('issues.closed')}
        </span>
        {issue.labels.map((label) => (
          <span className="issues-label" key={label}>
            {label}
          </span>
        ))}
        <span>
          {t('issues.author')}: {issue.author}
        </span>
        <span title={issue.createdAt}>{timeAgo(issue.createdAt)}</span>
      </div>

      {issue.body && <p className="issues-detail__body">{issue.body}</p>}

      <div className="issues-comments">
        <h4 className="issues-comments__title">
          {t('issues.comments')}
          <span className="issues-head__count">{issue.comments.length}</span>
        </h4>

        {issue.comments.length === 0 ? (
          <p className="issues-comments__empty">{t('issues.noComments')}</p>
        ) : (
          <ul className="issues-comments__list">
            {issue.comments.map((item) => (
              <li className="issues-comment" key={item.id}>
                <div className="issues-comment__head">
                  <span className="issues-comment__author">{item.author}</span>
                  <span title={item.createdAt}>{timeAgo(item.createdAt)}</span>
                </div>
                <p className="issues-comment__body">{item.body}</p>
              </li>
            ))}
          </ul>
        )}

        <form className="issues-comment-form" onSubmit={handleSubmit}>
          <textarea
            className="issues-textarea"
            rows={2}
            value={comment}
            placeholder={t('issues.commentPlaceholder')}
            aria-label={t('issues.commentPlaceholder')}
            onChange={(event) => setComment(event.target.value)}
          />
          <button type="submit" className="btn btn--primary btn--sm" disabled={!comment.trim() || busy}>
            {t('issues.commentSubmit')}
          </button>
        </form>
      </div>
    </section>
  );
}
