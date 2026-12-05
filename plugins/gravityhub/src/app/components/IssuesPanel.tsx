import { useState } from 'react';
import { t } from '../../i18n';
import { Icon } from './Icon';
import { IssueComposeForm } from './issues/IssueComposeForm';
import { IssueDetail } from './issues/IssueDetail';
import { IssueFilters } from './issues/IssueFilters';
import { IssueList } from './issues/IssueList';
import { useIssues } from './issues/useIssues';

export function IssuesPanel({ repoId, author }: { repoId: string; branch: string | null; author: string }) {
  const {
    issues,
    loading,
    error,
    busy,
    filter,
    setFilter,
    labelFilter,
    setLabelFilter,
    openCount,
    closedCount,
    labelOptions,
    visible,
    createIssue,
    toggleState,
    addComment,
  } = useIssues(repoId, author);

  const [selected, setSelected] = useState<number | null>(null);
  const [composing, setComposing] = useState(false);

  const active = selected === null ? null : issues.find((issue) => issue.number === selected) ?? null;

  const handleCreate = async (input: { title: string; body: string; labelText: string }): Promise<boolean> => {
    const created = await createIssue(input);
    if (created) {
      setComposing(false);
      setSelected(null);
    }
    return created;
  };

  return (
    <div className="issues">
      <div className="issues-head">
        <h2 className="issues-head__title">
          {t('issues.title')}
          <span className="issues-head__count">{issues.length}</span>
        </h2>
        <button
          type="button"
          className={composing ? 'btn btn--sm' : 'btn btn--primary btn--sm'}
          onClick={() => setComposing((value) => !value)}
        >
          <Icon name={composing ? 'arrowLeft' : 'plus'} size={14} />
          {composing ? t('issues.cancel') : t('issues.new')}
        </button>
      </div>

      {error && (
        <div className="issues-error" role="alert">
          <Icon name="shield" size={14} />
          <div className="issues-error__text">
            <div>{error.kind === 'load' ? t('panel.error') : error.message}</div>
            {error.kind === 'load' && <div className="issues-error__detail">{error.message}</div>}
          </div>
        </div>
      )}

      {composing && (
        <IssueComposeForm
          busy={busy}
          onCancel={() => setComposing(false)}
          onSubmit={handleCreate}
        />
      )}

      <IssueFilters
        filter={filter}
        totalCount={issues.length}
        openCount={openCount}
        closedCount={closedCount}
        labelOptions={labelOptions}
        labelFilter={labelFilter}
        onFilterChange={setFilter}
        onLabelFilterChange={setLabelFilter}
      />

      {active && (
        <IssueDetail
          issue={active}
          busy={busy}
          onClose={() => setSelected(null)}
          onToggleState={toggleState}
          onAddComment={addComment}
        />
      )}

      <IssueList
        loading={loading}
        issues={visible}
        selected={selected}
        onToggleSelected={(number) => setSelected((current) => (current === number ? null : number))}
      />
    </div>
  );
}
