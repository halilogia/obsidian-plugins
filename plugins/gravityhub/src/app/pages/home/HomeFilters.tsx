import { Icon } from '../../components/Icon';
import { t } from '../../../i18n';
import type { GroupChip, RepoScope } from './useRepoCatalog';

interface Props {
  query: string;
  onQueryChange: (value: string) => void;
  group: string;
  onGroupChange: (value: string) => void;
  scopedCount: number;
  chips: GroupChip[];
  starsError: string | null;
  starredOnly: boolean;
  starredCount: number;
  onToggleStarred: () => void;
  scope: RepoScope;
  archivedCount: number;
  onToggleArchived: () => void;
  unversionedCount: number;
  onToggleUnversioned: () => void;
  noRemoteCount: number;
  noRemoteOnly: boolean;
  onToggleNoRemote: () => void;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
}

export function HomeFilters({
  query,
  onQueryChange,
  group,
  onGroupChange,
  scopedCount,
  chips,
  starsError,
  starredOnly,
  starredCount,
  onToggleStarred,
  scope,
  archivedCount,
  onToggleArchived,
  unversionedCount,
  onToggleUnversioned,
  noRemoteCount,
  noRemoteOnly,
  onToggleNoRemote,
  hasActiveFilters,
  onClearFilters,
}: Props) {
  return (
    <div className="filters">
      <div className="filter-search">
        <Icon name="search" size={14} />
        <input
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder={t('home.search.placeholder')}
          aria-label={t('home.search.aria')}
        />
      </div>

      <button
        type="button"
        className={`chip ${group === '' ? 'chip--active' : ''}`}
        aria-pressed={group === ''}
        onClick={() => onGroupChange('')}
      >
        {t('home.filter.all')}
        <span className="chip__count">{scopedCount}</span>
      </button>

      {chips.map((item) => (
        <button
          key={item.name}
          type="button"
          className={`chip ${group === item.name ? 'chip--active' : ''}`}
          aria-pressed={group === item.name}
          onClick={() => onGroupChange(group === item.name ? '' : item.name)}
        >
          {item.name}
          <span className="chip__count">{item.count}</span>
        </button>
      ))}

      {starsError ? null : (
        <button
          type="button"
          className={`chip ${starredOnly ? 'chip--active' : ''}`}
          onClick={onToggleStarred}
          aria-pressed={starredOnly}
        >
          <span aria-hidden="true">★</span>
          {t('stars.filter')}
          <span className="chip__count">{starredCount}</span>
        </button>
      )}

      {archivedCount > 0 ? (
        <button
          type="button"
          className={`chip ${scope === 'archived' ? 'chip--active' : ''}`}
          aria-pressed={scope === 'archived'}
          onClick={onToggleArchived}
          title={t('home.filter.archived.title')}
        >
          <Icon name="folder" size={12} />
          {t('home.filter.archived')}
          <span className="chip__count">{archivedCount}</span>
        </button>
      ) : null}

      {unversionedCount > 0 ? (
        <button
          type="button"
          className={`chip ${scope === 'unversioned' ? 'chip--active' : ''}`}
          aria-pressed={scope === 'unversioned'}
          onClick={onToggleUnversioned}
          title={t('home.filter.unversioned.title')}
        >
          <Icon name="folder" size={12} />
          {t('home.filter.unversioned')}
          <span className="chip__count">{unversionedCount}</span>
        </button>
      ) : null}

      {noRemoteCount > 0 || noRemoteOnly ? (
        <button
          type="button"
          className={`chip ${noRemoteOnly ? 'chip--active' : ''}`}
          aria-pressed={noRemoteOnly}
          onClick={onToggleNoRemote}
          title={t('home.filter.noRemote.title')}
        >
          <Icon name="branch" size={12} />
          {t('home.filter.noRemote')}
          <span className="chip__count">{noRemoteCount}</span>
        </button>
      ) : null}

      {hasActiveFilters ? (
        <button
          type="button"
          className="chip chip--ghost"
          onClick={onClearFilters}
        >
          {t('home.filter.clear')}
        </button>
      ) : null}
    </div>
  );
}
