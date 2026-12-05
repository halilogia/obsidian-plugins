import { t } from '../../../i18n';
import type { IssueFilter } from './useIssues';

interface Props {
  filter: IssueFilter;
  totalCount: number;
  openCount: number;
  closedCount: number;
  labelOptions: string[];
  labelFilter: string | null;
  onFilterChange: (next: IssueFilter) => void;
  onLabelFilterChange: (next: string | null) => void;
}

export function IssueFilters({
  filter,
  totalCount,
  openCount,
  closedCount,
  labelOptions,
  labelFilter,
  onFilterChange,
  onLabelFilterChange,
}: Props) {
  return (
    <>
      <div className="issues-filters">
        <button
          type="button"
          className={filter === 'all' ? 'issues-chip issues-chip--active' : 'issues-chip'}
          aria-pressed={filter === 'all'}
          onClick={() => onFilterChange('all')}
        >
          {t('issues.title')}
          <span className="issues-chip__count">{totalCount}</span>
        </button>
        <button
          type="button"
          className={filter === 'open' ? 'issues-chip issues-chip--active' : 'issues-chip'}
          aria-pressed={filter === 'open'}
          onClick={() => onFilterChange('open')}
        >
          {t('issues.open')}
          <span className="issues-chip__count">{openCount}</span>
        </button>
        <button
          type="button"
          className={filter === 'closed' ? 'issues-chip issues-chip--active' : 'issues-chip'}
          aria-pressed={filter === 'closed'}
          onClick={() => onFilterChange('closed')}
        >
          {t('issues.closed')}
          <span className="issues-chip__count">{closedCount}</span>
        </button>
      </div>

      {labelOptions.length > 0 && (
        <div className="issues-label-filter" role="group" aria-label={t('issues.filterLabel')}>
          <span className="issues-label-filter__caption" aria-hidden="true">
            {t('issues.filterLabel')}
          </span>
          <button
            type="button"
            className={
              labelFilter === null
                ? 'issues-label-filter__chip issues-label-filter__chip--active'
                : 'issues-label-filter__chip'
            }
            aria-pressed={labelFilter === null}
            onClick={() => onLabelFilterChange(null)}
          >
            {t('issues.allLabels')}
          </button>
          {labelOptions.map((label) => (
            <button
              type="button"
              key={label}
              className={
                labelFilter === label
                  ? 'issues-label-filter__chip issues-label-filter__chip--active'
                  : 'issues-label-filter__chip'
              }
              aria-pressed={labelFilter === label}
              onClick={() => onLabelFilterChange(labelFilter === label ? null : label)}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
