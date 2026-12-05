import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { CommitList } from '../components/CommitList';
import { ComparePanel } from '../components/ComparePanel';
import { GraphPanel } from '../components/GraphPanel';
import { Icon } from '../components/Icon';
import { IssuesPanel } from '../components/IssuesPanel';
import { SearchPanel } from '../components/SearchPanel';
import { TagsPanel } from '../components/TagsPanel';
import { t } from '../../i18n';
import { repoPath, type RepoTab } from '../lib/router';
import { useClient, useRouter } from '../lib/ports';
import { useAsync } from '../lib/use-async';
import type { RepoDetail, TreeResponse } from '../lib/types';
import { RepoCodeTab } from './repo/RepoCodeTab';
import { RepoHeader } from './repo/RepoHeader';
import { RepoSidebar } from './repo/RepoSidebar';
import { useRepoPush } from './repo/useRepoPush';

interface Props {
  id: string;
  path: string;
  branch: string | null;
  tab: RepoTab;
  onOpenPalette?: () => void;
}

export function RepoPage({ id, path, branch, tab, onOpenPalette }: Props) {
  const client = useClient();
  const router = useRouter();
  const [fileQuery, setFileQuery] = useState('');
  const deferredFileQuery = useDeferredValue(fileQuery);
  const detail = useAsync<RepoDetail>(() => client.repo(id, branch), [id, branch, client]);
  const tree = useAsync<TreeResponse>(() => client.tree(id, path, branch), [id, path, branch, client]);
  const starsState = useAsync<string[]>(() => client.stars(), [client]);
  const [starred, setStarred] = useState(false);
  const { pushing, pushConfirm, pushResult, resetPush, handlePush } = useRepoPush(client, id, detail.reload);

  useEffect(() => {
    setStarred(starsState.data?.includes(id) ?? false);
  }, [starsState.data, id]);

  const handleToggleStar = async (): Promise<void> => {
    const next = !starred;
    setStarred(next);
    try {
      const confirmed = await client.toggleStar(id);
      setStarred(confirmed);
    } catch {
      setStarred(!next);
    }
  };

  const summary = detail.data?.summary;
  const entries = tree.data?.entries ?? [];
  /** Subfolder routes always show the code tab; only the repo root carries a tab in the URL. */
  const activeTab: RepoTab = path ? 'code' : tab;

  useEffect(() => {
    setFileQuery('');
    resetPush();
  }, [id, path, resetPush]);

  const visibleEntries = useMemo(() => {
    const term = deferredFileQuery.trim().toLowerCase();
    if (!term) return entries;
    return entries.filter((entry) => entry.name.toLowerCase().includes(term));
  }, [entries, deferredFileQuery]);

  const readmeBaseDir = useMemo(() => {
    if (!detail.data?.readme) return '';
    return path ? path.replace(/\/[^/]*$/, '') : '';
  }, [detail.data, path]);

  if (detail.loading && !summary) {
    return (
      <div className="container">
        <div className="skeleton" style={{ height: 56, marginTop: 24 }} />
        <div className="skeleton" style={{ height: 240 }} />
      </div>
    );
  }

  if (detail.error) {
    return (
      <div className="container" style={{ paddingTop: 24 }}>
        <div className="error-box" role="alert">
          <Icon name="shield" size={16} />
          <span>{detail.error}</span>
        </div>
        <p className="state-actions">
          <button type="button" className="btn btn--sm" onClick={() => detail.reload()}>
            <Icon name="sync" size={14} />
            {t('common.retry')}
          </button>
          <a href="#/" className="back-link">
            <Icon name="arrowLeft" size={14} />
            {t('common.backToRepos')}
          </a>
        </p>
      </div>
    );
  }

  if (!summary || !detail.data) return null;

  return (
    <div className="container">
      <RepoHeader
        summary={summary}
        activeTab={activeTab}
        client={client}
        starred={starred}
        onToggleStar={() => void handleToggleStar()}
        pushing={pushing}
        pushConfirm={pushConfirm}
        pushResult={pushResult}
        onPush={() => void handlePush()}
        onRefresh={() => {
          detail.reload();
          tree.reload();
        }}
        onSelectTab={(next) => router.navigate(repoPath(id, branch, next))}
      />

      <div className="layout">
        <main>
          <div
            id={`repo-panel-${activeTab}`}
            role="tabpanel"
            aria-labelledby={`repo-tab-${activeTab}`}
            aria-busy={tree.loading}
            tabIndex={-1}
          >
            {activeTab === 'code' ? (
              <RepoCodeTab
                detail={detail.data}
                path={path}
                branch={branch}
                activeTab={activeTab}
                fileQuery={fileQuery}
                entries={entries}
                visibleEntries={visibleEntries}
                treeLoading={tree.loading}
                treeError={tree.error}
                readmeBaseDir={readmeBaseDir}
                onFileQueryChange={setFileQuery}
                onBranchChange={(next) =>
                  router.navigate(repoPath(summary.id, next === summary.branch ? null : next, activeTab))
                }
                onRetryTree={tree.reload}
                onOpenPalette={onOpenPalette}
              />
            ) : activeTab === 'commits' ? (
              detail.data.commits.length === 0 ? (
                <div className="empty">
                  {summary.isGit ? t('repo.empty.noCommits') : t('repo.empty.notGit')}
                </div>
              ) : (
                <CommitList repoId={summary.id} commits={detail.data.commits} branch={branch} />
              )
            ) : activeTab === 'issues' ? (
              <IssuesPanel repoId={summary.id} branch={branch} author={summary.owner} />
            ) : activeTab === 'tags' ? (
              <TagsPanel repoId={summary.id} branch={branch} />
            ) : activeTab === 'compare' ? (
              <ComparePanel repoId={summary.id} branch={branch} branches={detail.data.branches} />
            ) : activeTab === 'graph' ? (
              <GraphPanel repoId={summary.id} branch={branch} />
            ) : (
              <SearchPanel repoId={summary.id} branch={branch} />
            )}
          </div>
        </main>

        <RepoSidebar
          detail={detail.data}
          branch={branch}
          client={client}
          entries={entries}
          onDescriptionUpdated={detail.reload}
        />
      </div>
    </div>
  );
}
