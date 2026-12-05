import { useState } from 'react';
import { CreateRepoDialog } from '../components/CreateRepoDialog';
import { Icon } from '../components/Icon';
import { RepoRow } from '../components/RepoRow';
import { SortSelect } from '../components/SortSelect';
import { t } from '../../i18n';
import { formatNumber } from '../lib/format';
import type { Session } from '../lib/types';
import { HomeFilters } from './home/HomeFilters';
import { HomeSidebar } from './home/HomeSidebar';
import { useRepoCatalog } from './home/useRepoCatalog';

export function HomePage({ session }: { session: Session | null }) {
  const catalog = useRepoCatalog();
  const [createOpen, setCreateOpen] = useState(false);
  const [createdId, setCreatedId] = useState<string | null>(null);

  const handleCreated = (id: string): void => {
    setCreateOpen(false);
    setCreatedId(id);
    catalog.state.reload();
  };

  return (
    <div className="container">
      <section className="hero">
        <h1 className="hero__title">{t('home.title')}</h1>
        <p className="hero__subtitle">{t('home.subtitle', { root: session?.root ?? 'github' })}</p>
      </section>

      <HomeFilters
        query={catalog.query}
        onQueryChange={catalog.setQuery}
        group={catalog.group}
        onGroupChange={catalog.setGroup}
        scopedCount={catalog.scopedRepos.length}
        chips={catalog.chips}
        starsError={catalog.starsError}
        starredOnly={catalog.starredOnly}
        starredCount={catalog.starredCount}
        onToggleStarred={() => catalog.setStarredOnly((current) => !current)}
        scope={catalog.scope}
        archivedCount={catalog.archivedCount}
        onToggleArchived={() => catalog.toggleScope('archived')}
        unversionedCount={catalog.unversionedCount}
        onToggleUnversioned={() => catalog.toggleScope('unversioned')}
        noRemoteCount={catalog.noRemoteCount}
        noRemoteOnly={catalog.noRemoteOnly}
        onToggleNoRemote={() => catalog.setNoRemoteOnly((current) => !current)}
        hasActiveFilters={catalog.hasActiveFilters}
        onClearFilters={catalog.clearFilters}
      />

      <div className="layout">
        <main>
          {catalog.state.error ? (
            <div className="error-box" role="alert">
              <Icon name="shield" size={16} />
              <span style={{ flex: 1 }}>{catalog.state.error}</span>
              <button type="button" className="btn btn--sm" onClick={() => catalog.state.reload()}>
                <Icon name="sync" size={14} />
                {t('common.retry')}
              </button>
            </div>
          ) : null}

          <div className="list-meta">
            <span>
              {t('home.list.count', { count: formatNumber(catalog.repos.length) })}
              {catalog.query ? ` · "${catalog.query}"` : ''}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn--sm"
                onClick={() => void catalog.refresh()}
                disabled={catalog.refreshing}
                title={t('home.refresh')}
              >
                <Icon name="sync" size={14} className={catalog.refreshing ? 'spin' : undefined} />
                {t('repo.refresh')}
              </button>
              <button type="button" className="btn btn--sm" onClick={() => setCreateOpen(true)}>
                <Icon name="plus" size={14} />
                {t('repo.create')}
              </button>
              <SortSelect value={catalog.sort} onChange={catalog.setSort} />
            </span>
          </div>

          {createdId ? (
            <div className="create-repo-notice" role="status">
              <Icon name="check" size={14} />
              <span>{t('repo.created', { id: createdId })}</span>
            </div>
          ) : null}

          {catalog.state.loading ? (
            <div>
              {Array.from({ length: 6 }).map((_, index) => (
                <div className="skeleton" key={index} />
              ))}
            </div>
          ) : catalog.repos.length === 0 ? (
            <div className="empty">
              <span>
                {catalog.starredOnly
                  ? t('stars.empty')
                  : catalog.all.length === 0
                    ? t('list.empty.root')
                    : t('list.empty')}
              </span>
              {catalog.all.length === 0 ? (
                <button type="button" className="btn btn--sm" onClick={() => setCreateOpen(true)}>
                  <Icon name="plus" size={14} />
                  {t('repo.create')}
                </button>
              ) : catalog.hasActiveFilters ? (
                <button type="button" className="btn btn--sm" onClick={catalog.clearFilters}>
                  {t('home.filter.clear')}
                </button>
              ) : null}
            </div>
          ) : (
            <div className="repo-list">
              {catalog.repos.map((repo) => (
                <RepoRow
                  repo={repo}
                  key={repo.id}
                  starred={catalog.starredSet.has(repo.id)}
                  onStarredChange={catalog.handleStarredChange}
                />
              ))}
            </div>
          )}
        </main>

        <HomeSidebar
          session={session}
          stats={catalog.stats}
          archivedCount={catalog.archivedCount}
          chips={catalog.chips}
          group={catalog.group}
          onGroupChange={catalog.setGroup}
          refreshing={catalog.refreshing}
          onRefresh={() => void catalog.refresh()}
        />
      </div>

      <CreateRepoDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={handleCreated}
      />
    </div>
  );
}
