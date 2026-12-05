import { DiffView } from '../components/DiffView';
import { Icon } from '../components/Icon';
import { t } from '../../i18n';
import { formatDate } from '../lib/format';
import { useClient } from '../lib/ports';
import { commitPath, repoPath } from '../lib/router';
import { useAsync } from '../lib/use-async';
import type { CommitDetail } from '../lib/types';

export function CommitPage({
  id,
  sha,
  branch,
  file = null,
  line = null,
}: {
  id: string;
  sha: string;
  branch: string | null;
  file?: string | null;
  line?: number | null;
}) {
  const client = useClient();
  const commit = useAsync<CommitDetail>(() => client.commit(id, sha), [id, sha, client]);

  if (commit.error) {
    return (
      <div className="container" style={{ paddingTop: 24 }}>
        <div className="error-box" role="alert">
          <Icon name="shield" size={16} />
          <span>{commit.error}</span>
        </div>
        <p className="state-actions">
          <button type="button" className="btn btn--sm" onClick={() => commit.reload()}>
            <Icon name="sync" size={14} />
            {t('common.retry')}
          </button>
          <a href={`#${repoPath(id, branch)}`} className="back-link">
            <Icon name="arrowLeft" size={14} />
            {t('common.backToRepo')}
          </a>
        </p>
      </div>
    );
  }

  const data = commit.data;

  return (
    <div className="container">
      <div style={{ padding: '20px 0 0' }}>
        <a className="back-link" href={`#${repoPath(id, branch)}`}>
          <Icon name="arrowLeft" size={14} />
          {id.split('/').pop()}
        </a>
      </div>

      {!data ? (
        <div className="skeleton" style={{ height: 120, marginTop: 16 }} />
      ) : (
        <>
          <header className="commit-head">
            <h1 className="commit-head__title">{data.subject || t('common.noMessage')}</h1>
            <div className="commit-head__meta">
              <span className="pill pill--state pill--open">
                <Icon name="commit" size={12} />
                {data.shortSha}
              </span>
              <span>
                <strong style={{ color: 'var(--fg)' }}>{data.author}</strong> · {formatDate(data.date)}
              </span>
              <span className="commit-head__stats">
                <span>{t('commit.files', { count: data.files.length })}</span>
                <span className="additions">+{data.additions}</span>
                <span className="deletions">−{data.deletions}</span>
              </span>
              {data.parents.length > 1 ? <span className="pill">{t('commit.merge')}</span> : null}
              <a className="sha" href={`#${commitPath(id, data.sha)}`} title={data.sha}>
                {data.sha.slice(0, 10)}
              </a>
            </div>
            {data.body ? (
              <pre
                className="mono muted"
                style={{ whiteSpace: 'pre-wrap', margin: 0, fontSize: 12, lineHeight: 1.5 }}
              >
                {data.body}
              </pre>
            ) : null}
          </header>

          <DiffView
            files={data.files}
            focusFile={file}
            focusLine={line}
            repoId={id}
            sha={sha}
            branch={branch}
          />
        </>
      )}
    </div>
  );
}


