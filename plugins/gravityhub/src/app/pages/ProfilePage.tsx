import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Avatar } from '../components/Avatar';
import { Icon } from '../components/Icon';
import { RepoRow } from '../components/RepoRow';
import { SortSelect } from '../components/SortSelect';
import { t } from '../../i18n';
import { formatNumber, timeAgo } from '../lib/format';
import { useClient } from '../lib/ports';
import { sortRepos, type RepoSortKey } from '../lib/sort';
import { useAsync } from '../lib/use-async';
import type { RepoListResponse, RepoSummary, Session } from '../lib/types';

const EMPTY_REPOS: RepoSummary[] = [];

export function ProfilePage({ session }: { session: Session | null }) {
  const client = useClient();
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [sort, setSort] = useState<RepoSortKey>('updated');
  const [starred, setStarred] = useState<string[]>([]);
  const state = useAsync<RepoListResponse>(() => client.listRepos(), [client]);
  const starsState = useAsync<string[]>(() => client.stars(), [client]);

  useEffect(() => {
    if (starsState.data) setStarred(starsState.data);
  }, [starsState.data]);

  const starredSet = useMemo(() => new Set(starred), [starred]);
  const all = state.data?.repos ?? EMPTY_REPOS;

  const { gitRepos, archived, unversionedTotal } = useMemo(() => {
    const git: RepoSummary[] = [];
    let archivedCount = 0;
    let unversionedCount = 0;
    for (const repo of all) {
      if (repo.archived) {
        if (repo.isGit) archivedCount += 1;
      } else if (repo.isGit) {
        git.push(repo);
      } else {
        unversionedCount += 1;
      }
    }
    return { gitRepos: git, archived: archivedCount, unversionedTotal: unversionedCount };
  }, [all]);

  const repos = useMemo(() => {
    const term = deferredQuery.trim().toLowerCase();
    const filtered = term
      ? gitRepos.filter(
          (repo) =>
            repo.name.toLowerCase().includes(term) ||
            repo.description.toLowerCase().includes(term) ||
            repo.languages.some((language) => language.name.toLowerCase().includes(term)),
        )
      : gitRepos;
    return sortRepos(filtered, sort);
  }, [gitRepos, deferredQuery, sort]);

  const totals = useMemo(() => {
    let commits = 0;
    let files = 0;
    let pushes = 0;
    let unpushed = 0;
    let noRemote = 0;
    let starredCount = 0;
    let latestPush: string | null = null;

    for (const repo of repos) {
      commits += repo.commitCount;
      files += repo.fileCount;
      pushes += repo.pushCount;
      unpushed += repo.ahead;
      if (!repo.remote) noRemote += 1;
      if (starredSet.has(repo.id)) starredCount += 1;
      if (repo.lastPush && (!latestPush || repo.lastPush > latestPush)) {
        latestPush = repo.lastPush;
      }
    }

    return {
      repos: repos.length,
      commits,
      files,
      pushes,
      unpushed,
      unversioned: unversionedTotal,
      noRemote,
      starred: starredCount,
      latestPush,
    };
  }, [repos, unversionedTotal, starredSet]);

  const handleStarredChange = useCallback((id: string, value: boolean): void => {
    setStarred((current) =>
      value ? [...current.filter((item) => item !== id), id] : current.filter((item) => item !== id),
    );
  }, []);

  const name = session?.user.name ?? t('common.localUser');
  const login = session?.user.login ?? 'local';

  return (
    <div className="container">
      <header className="profile-hero">
        <Avatar name={name} size={200} />

        <div className="profile-hero__info">
          <h1 className="profile-hero__name">{name}</h1>
          <p className="profile-hero__login">@{login}</p>
          <p className="profile-hero__meta">
            <span className="pill">{t('common.localUser')}</span>
            {session?.user.email ? <span>{session.user.email}</span> : null}
            {session?.gitVersion ? <span>{session.gitVersion}</span> : null}
          </p>

          <div className="profile-hero__stats">
            <span>
              <strong>{formatNumber(totals.repos)}</strong> {t('profile.stat.repos')}
            </span>
            <span>
              <strong>{formatNumber(totals.commits)}</strong> {t('profile.stat.commits')}
            </span>
            <span>
              <strong>{formatNumber(totals.pushes)}</strong> {t('profile.stat.pushes')}
            </span>
            <span>
              <strong>{formatNumber(totals.unpushed)}</strong> {t('profile.stat.unpushed')}
            </span>
          </div>

          <div className="profile-hero__stats">
            <span>
              <strong>{formatNumber(totals.files)}</strong> {t('profile.stat.files')}
            </span>
            <span>
              <strong>{formatNumber(totals.starred)}</strong> {t('stars.filter')}
            </span>
            {archived > 0 ? (
              <span className="muted">{t('profile.stat.archived', { count: formatNumber(archived) })}</span>
            ) : null}
            {totals.unversioned > 0 ? (
              <span className="muted">{t('profile.stat.unversioned', { count: formatNumber(totals.unversioned) })}</span>
            ) : null}
            {totals.noRemote > 0 ? (
              <span className="muted">{t('profile.stat.noRemote', { count: formatNumber(totals.noRemote) })}</span>
            ) : null}
            {totals.latestPush ? (
              <span className="muted">{t('repo.lastPush', { time: timeAgo(totals.latestPush) })}</span>
            ) : null}
          </div>

          <div className="profile-hero__actions">
            <a className="btn" href="#/">
              <Icon name="repo" size={14} />
              {t('profile.allRepos')}
            </a>
          </div>
        </div>
      </header>

      <section className="profile-repos">
        <div className="profile-repos__head">
          <h2>
            {t('home.title')} <span className="counter">{formatNumber(repos.length)}</span>
          </h2>
          <div className="profile-repos__tools">
            <div className="filter-search">
              <Icon name="search" size={14} />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t('topbar.search.placeholder')}
                aria-label={t('topbar.search.aria')}
              />
            </div>
            <SortSelect value={sort} onChange={setSort} id="profile-sort" />
          </div>
        </div>

        {state.error ? (
          <div className="error-box" role="alert">
            <Icon name="shield" size={16} />
            <span>{state.error}</span>
          </div>
        ) : null}

        {state.loading ? (
          <div>
            {Array.from({ length: 4 }).map((_, index) => (
              <div className="skeleton" key={index} />
            ))}
          </div>
        ) : repos.length === 0 ? (
          <div className="empty">{t('list.empty')}</div>
        ) : (
          <div className="repo-list">
            {repos.map((repo) => (
              <RepoRow
                repo={repo}
                key={repo.id}
                starred={starredSet.has(repo.id)}
                onStarredChange={handleStarredChange}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
