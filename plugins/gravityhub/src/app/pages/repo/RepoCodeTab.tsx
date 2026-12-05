import { FileTable } from '../../components/FileTable';
import { Icon } from '../../components/Icon';
import { Markdown } from '../../components/Markdown';
import { t } from '../../../i18n';
import { formatNumber } from '../../lib/format';
import { repoPath, treePath, type RepoTab } from '../../lib/router';
import type { RepoDetail, TreeEntry } from '../../lib/types';

function Breadcrumbs({ repoId, path, branch }: { repoId: string; path: string; branch: string | null }) {
  const segments = path.split('/').filter(Boolean);
  if (segments.length === 0) return null;

  return (
    <nav className="breadcrumb" aria-label={t('repo.breadcrumb.aria')}>
      <a href={`#${repoPath(repoId, branch)}`} className="mono" style={{ fontSize: 12 }}>
        {repoId.split('/').pop()}
      </a>
      {segments.map((segment, index) => {
        const target = segments.slice(0, index + 1).join('/');
        return (
          <span key={target} style={{ display: 'inline-flex', alignItems: 'center' }}>
            <span className="breadcrumb__sep">/</span>
            <a href={`#${treePath(repoId, target, branch)}`} className="mono" style={{ fontSize: 12 }}>
              {segment}
            </a>
          </span>
        );
      })}
    </nav>
  );
}

interface Props {
  detail: RepoDetail;
  path: string;
  branch: string | null;
  activeTab: RepoTab;
  fileQuery: string;
  entries: TreeEntry[];
  visibleEntries: TreeEntry[];
  treeLoading: boolean;
  treeError: string | null;
  readmeBaseDir: string;
  onFileQueryChange: (value: string) => void;
  onBranchChange: (nextBranch: string) => void;
  onRetryTree: () => void;
  onOpenPalette?: () => void;
}

export function RepoCodeTab({
  detail,
  path,
  branch,
  fileQuery,
  entries,
  visibleEntries,
  treeLoading,
  treeError,
  readmeBaseDir,
  onFileQueryChange,
  onBranchChange,
  onRetryTree,
  onOpenPalette,
}: Props) {
  const { summary, branches, readme } = detail;

  return (
    <>
      <div className="repo-toolbar">
        {summary.isGit && branches.length > 0 ? (
          <span className="branch-pill" title={t('repo.branch.select')}>
            <Icon name="branch" size={14} />
            <select
              className="branch-select"
              value={branch ?? summary.branch ?? ''}
              aria-label={t('repo.branch.select')}
              onChange={(event) => onBranchChange(event.target.value)}
            >
              {branches.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </span>
        ) : (
          <span className="branch-pill muted">
            <Icon name="folder" size={14} />
            {summary.isGit ? (summary.branch || 'HEAD') : t('common.unversioned')}
          </span>
        )}
        <Breadcrumbs repoId={summary.id} path={path} branch={branch} />
        <div className="file-filter" style={{ marginLeft: 'auto', marginBottom: 0 }}>
          <div className="filter-search filter-search--compact">
            <Icon name="search" size={14} />
            <input
              type="search"
              value={fileQuery}
              onChange={(event) => onFileQueryChange(event.target.value)}
              placeholder={t('repo.filterFiles.placeholder')}
              aria-label={t('repo.filterFiles.aria')}
            />
          </div>
          {fileQuery ? (
            <span className="muted" style={{ fontSize: 12 }}>
              {visibleEntries.length} / {entries.length}
            </span>
          ) : null}
          {onOpenPalette ? (
            <button
              type="button"
              className="btn btn--sm"
              onClick={onOpenPalette}
              title={t('palette.open')}
            >
              <kbd className="kbd kbd--inline">Ctrl K</kbd>
            </button>
          ) : null}
          <span className="muted" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
            {t('repo.filesCount', { count: formatNumber(summary.fileCount) })}
          </span>
        </div>
      </div>

      {treeError ? (
        <div className="error-box" role="alert">
          <Icon name="shield" size={16} />
          <span style={{ flex: 1 }}>{treeError}</span>
          <button type="button" className="btn btn--sm" onClick={onRetryTree}>
            <Icon name="sync" size={14} />
            {t('common.retry')}
          </button>
        </div>
      ) : null}

      {path ? (
        <div style={{ marginBottom: 16 }}>
          <a
            className="back-link"
            href={`#${path.includes('/') ? treePath(summary.id, path.replace(/\/[^/]*$/, ''), branch) : repoPath(summary.id, branch)}`}
          >
            <Icon name="arrowLeft" size={14} />
            {t('repo.parent')}
          </a>
        </div>
      ) : null}

      <FileTable
        repoId={summary.id}
        entries={visibleEntries}
        branch={branch}
        loading={treeLoading}
        isGit={summary.isGit}
        lastCommit={summary.lastCommit}
        emptyLabel={fileQuery ? t('fileTable.noMatch') : undefined}
      />

      {!path && readme ? (
        <div className="box" style={{ marginTop: 24 }}>
          <div className="box__header">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <Icon name="file" size={14} />
              {readme.name}
            </span>
          </div>
          <Markdown markdown={readme.markdown} repoId={summary.id} baseDir={readmeBaseDir} />
        </div>
      ) : null}
    </>
  );
}
