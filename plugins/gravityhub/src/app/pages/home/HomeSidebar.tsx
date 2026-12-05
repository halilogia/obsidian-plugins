import { Avatar } from '../../components/Avatar';
import { CopyButton } from '../../components/CopyButton';
import { Icon } from '../../components/Icon';
import { t } from '../../../i18n';
import { formatNumber } from '../../lib/format';
import type { Session } from '../../lib/types';
import type { GroupChip } from './useRepoCatalog';

interface Props {
  session: Session | null;
  stats: {
    repos: number;
    git: number;
    commits: number;
    files: number;
    pushes: number;
  };
  archivedCount: number;
  chips: GroupChip[];
  group: string;
  onGroupChange: (value: string) => void;
  refreshing: boolean;
  onRefresh: () => void;
}

export function HomeSidebar({
  session,
  stats,
  archivedCount,
  chips,
  group,
  onGroupChange,
  refreshing,
  onRefresh,
}: Props) {
  return (
    <aside className="sidebar">
      <div className="card">
        <a className="profile" href="#/user" style={{ textDecoration: 'none', color: 'inherit' }}>
          <Avatar name={session?.user.name ?? 'GravityHub'} size={48} />
          <div>
            <div className="profile__name">{session?.user.name ?? t('common.localUser')}</div>
            <div className="profile__login">@{session?.user.login ?? 'local'}</div>
          </div>
        </a>
        <div className="stats-grid" style={{ marginTop: 16 }}>
          <div>
            <strong>{formatNumber(stats.repos)}</strong>
            {t('home.sidebar.stat.repos')}
          </div>
          <div>
            <strong>{formatNumber(stats.git)}</strong>
            {t('home.sidebar.stat.git')}
          </div>
          <div>
            <strong>{formatNumber(stats.commits)}</strong>
            {t('home.sidebar.stat.commits')}
          </div>
          <div>
            <strong>{formatNumber(stats.files)}</strong>
            {t('home.sidebar.stat.files')}
          </div>
          <div>
            <strong>{formatNumber(stats.pushes)}</strong>
            {t('home.sidebar.stat.pushes')}
          </div>
          <div>
            <strong>{formatNumber(archivedCount)}</strong>
            {t('home.sidebar.stat.archived')}
          </div>
        </div>
        <div style={{ marginTop: 16 }}>
          <CopyButton value={session?.root ?? ''} label={t('home.copyRoot')} />
        </div>
      </div>

      {chips.length > 0 ? (
        <div className="box">
          <div className="box__header">
            <span>{t('home.sidebar.categories')}</span>
            <span className="muted" style={{ fontWeight: 400, fontSize: 12 }}>
              {chips.length}
            </span>
          </div>
          {chips.map((item) => (
            <button
              key={item.name}
              type="button"
              className="box__row"
              onClick={() => onGroupChange(item.name === group ? '' : item.name)}
              style={{
                width: '100%',
                border: 'none',
                borderBottom: '1px solid var(--border-subtle)',
                background: item.name === group ? 'var(--surface)' : 'transparent',
                textAlign: 'left',
                cursor: 'pointer',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <Icon name="folder" size={14} />
                {item.name}
              </span>
              <span className="muted" style={{ fontSize: 12 }}>
                {item.count}
              </span>
            </button>
          ))}
        </div>
      ) : null}

      <div className="card">
        <h3>{t('home.sidebar.source')}</h3>
        <p className="root-path" style={{ marginTop: 8 }}>
          {session?.root ?? t('common.loading')}
        </p>
        <button type="button" className="btn btn--sm" onClick={onRefresh} disabled={refreshing} style={{ marginTop: 12 }}>
          <Icon name="sync" size={14} className={refreshing ? 'spin' : undefined} />
          {refreshing ? t('home.refreshing') : t('home.refresh')}
        </button>
      </div>
    </aside>
  );
}
