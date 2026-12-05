import type { KeyboardEvent } from 'react';
import { CopyButton } from '../../components/CopyButton';
import { Icon } from '../../components/Icon';
import { t } from '../../../i18n';
import { formatNumber } from '../../lib/format';
import { repoPath, type RepoTab } from '../../lib/router';
import type { RepoClient } from '../../lib/ports';
import type { RepoSummary } from '../../lib/types';
import type { PushResult } from './useRepoPush';

const ALL_TABS: RepoTab[] = ['code', 'commits', 'issues', 'tags', 'compare', 'graph', 'search'];
const UNVERSIONED_TABS: RepoTab[] = ['code', 'issues', 'search'];

const TAB_ICONS: Record<RepoTab, 'file' | 'commit' | 'issue' | 'tag' | 'branch' | 'search'> = {
  code: 'file',
  commits: 'commit',
  issues: 'issue',
  tags: 'tag',
  compare: 'branch',
  graph: 'commit',
  search: 'search',
};

interface Props {
  summary: RepoSummary;
  activeTab: RepoTab;
  client: RepoClient;
  starred: boolean;
  onToggleStar: () => void;
  pushing: boolean;
  pushConfirm: boolean;
  pushResult: PushResult | null;
  onPush: () => void;
  onRefresh: () => void;
  onSelectTab: (tab: RepoTab) => void;
}

/** Arrow keys move between tabs (WAI-ARIA tablist pattern). */
function handleTabKeys(event: KeyboardEvent<HTMLElement>): void {
  const keys = ['ArrowRight', 'ArrowLeft', 'Home', 'End'];
  if (!keys.includes(event.key)) return;

  const nodes = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
  if (nodes.length === 0) return;
  const current = nodes.findIndex((node) => node === document.activeElement);
  const index = current < 0 ? 0 : current;

  const next =
    event.key === 'Home'
      ? 0
      : event.key === 'End'
        ? nodes.length - 1
        : event.key === 'ArrowRight'
          ? (index + 1) % nodes.length
          : (index + nodes.length - 1) % nodes.length;

  event.preventDefault();
  nodes[next]?.focus();
  nodes[next]?.click();
}

export function RepoHeader({
  summary,
  activeTab,
  client,
  starred,
  onToggleStar,
  pushing,
  pushConfirm,
  pushResult,
  onPush,
  onRefresh,
  onSelectTab,
}: Props) {
  const tabs = summary.isGit ? ALL_TABS : UNVERSIONED_TABS;

  return (
    <header className="repo-header">
      <div style={{ marginBottom: 8 }}>
        <a href="#/" className="back-link">
          <Icon name="arrowLeft" size={14} />
          {t('common.backToRepos')}
        </a>
      </div>
      <div className="repo-header__top">
        <Icon name="repo" size={16} />
        <a className="repo-header__owner" href="#/user">
          {summary.owner}
        </a>
        <span className="repo-header__sep">/</span>
        <a className="repo-header__name" href={`#${repoPath(summary.id)}`} style={{ color: 'var(--accent)' }}>
          {summary.name}
        </a>
        <button
          type="button"
          className="star-btn"
          style={{ alignSelf: 'center' }}
          aria-pressed={starred}
          aria-label={starred ? t('stars.unstar') : t('stars.star')}
          title={starred ? t('stars.unstar') : t('stars.star')}
          onClick={onToggleStar}
        >
          <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" focusable="false">
            <path
              d="M8 1.9l1.85 3.8 4.15.6-3 2.95.7 4.15L8 11.45 4.3 13.4l.7-4.15-3-2.95 4.15-.6z"
              fill={starred ? 'currentColor' : 'none'}
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </svg>
        </button>
        <span className={`pill ${summary.isGit ? '' : 'pill--unversioned'}`}>
          {summary.isGit ? t('repo.pill.git') : t('common.unversioned')}
        </span>
        {summary.archived ? <span className="pill pill--archive">{t('common.archived')}</span> : null}
        {summary.dirty ? (
          <span className="pill pill--dirty">
            {t('repo.changes', { count: formatNumber(summary.changedFiles) })}
          </span>
        ) : null}

        <div className="repo-header__actions">
          {summary.isGit && summary.remote && !summary.archived && summary.ahead > 0 && client.push ? (
            <button
              type="button"
              className={`btn ${pushConfirm ? 'btn--primary' : ''}`}
              disabled={pushing}
              onClick={onPush}
              title={t('repo.pushAheadHint', { count: formatNumber(summary.ahead) })}
            >
              <Icon name="branch" size={14} />
              {pushing
                ? t('repo.pushing')
                : pushConfirm
                  ? t('repo.pushConfirm')
                  : `${t('repo.push')} (${formatNumber(summary.ahead)})`}
            </button>
          ) : null}
          {client.openMessages ? (
            <button
              type="button"
              className="btn"
              title={t('repo.openMessagesTitle')}
              onClick={() => void client.openMessages?.(summary.name)}
            >
              <Icon name="comment" size={14} />
              {t('repo.openMessages')}
            </button>
          ) : null}
          <CopyButton value={summary.path} label={t('repo.copyPath')} />
          <button type="button" className="btn" onClick={onRefresh}>
            <Icon name="sync" size={14} />
            {t('repo.refresh')}
          </button>
        </div>
      </div>

      {pushResult ? (
        <div className={pushResult.ok ? 'notice' : 'error-box'} role={pushResult.ok ? 'status' : 'alert'}>
          <Icon name={pushResult.ok ? 'check' : 'shield'} size={16} />
          <span style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
            <span>{pushResult.text}</span>
            {pushResult.detail ? (
              <span className="mono" style={{ fontSize: 11, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                {pushResult.detail}
              </span>
            ) : null}
          </span>
        </div>
      ) : null}

      {summary.description ? <p className="repo-header__desc">{summary.description}</p> : null}

      <nav
        className="tabs repo-tabs"
        role="tablist"
        aria-label={t('repo.tabs.aria')}
        onKeyDown={handleTabKeys}
      >
        {tabs.map((item) => (
          <button
            key={item}
            id={`repo-tab-${item}`}
            type="button"
            role="tab"
            aria-selected={activeTab === item}
            aria-controls={`repo-panel-${item}`}
            tabIndex={activeTab === item ? 0 : -1}
            className={`tab ${activeTab === item ? 'tab--active' : ''}`}
            onClick={() => onSelectTab(item)}
          >
            <Icon name={TAB_ICONS[item]} size={14} />
            {t(`repo.tabs.${item}`)}
            {item === 'commits' ? (
              <span className="tab__count">{formatNumber(summary.commitCount)}</span>
            ) : null}
          </button>
        ))}
      </nav>
    </header>
  );
}
