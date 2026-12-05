import { t } from '../../i18n';
import { REPO_SORT_OPTIONS, type RepoSortKey } from '../lib/sort';

interface Props {
  value: RepoSortKey;
  onChange: (value: RepoSortKey) => void;
  id?: string;
}

export function SortSelect({ value, onChange, id = 'repo-sort' }: Props) {
  return (
    <span className="sort-control">
      <label htmlFor={id} className="muted">
        {t('sort.label')}
      </label>
      <select
        id={id}
        className="sort-select"
        value={value}
        onChange={(event) => onChange(event.target.value as RepoSortKey)}
      >
        {REPO_SORT_OPTIONS.map((option) => (
          <option key={option.key} value={option.key}>
            {t(option.labelKey)}
          </option>
        ))}
      </select>
    </span>
  );
}
