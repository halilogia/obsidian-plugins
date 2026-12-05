import { useEffect, useState, type FormEvent } from 'react';
import { Avatar } from './Avatar';
import { Icon } from './Icon';
import { t } from '../../i18n';
import { emitSearch, onTopBarSearchSync } from '../lib/search-bus';
import { useRouter } from '../lib/ports';
import { searchAllPath } from '../lib/router';
import type { Session } from '../lib/types';
import type { Theme } from '../lib/theme';

interface Props {
  session: Session | null;
  theme: Theme;
  activeRoute: string;
  onToggleTheme: () => void;
  onOpenPalette: () => void;
}

const IS_MAC = /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent);

export function TopBar({ session, theme, activeRoute, onToggleTheme, onOpenPalette }: Props) {
  const [term, setTerm] = useState('');
  const router = useRouter();

  useEffect(() => onTopBarSearchSync(setTerm), []);

  const submit = (event: FormEvent): void => {
    event.preventDefault();
    router.navigate('/');
    emitSearch(term.trim());
  };

  return (
    <header className="topbar">
      <div className="topbar__inner">
        <a className="brand" href="#/">
          <span className="brand__mark">
            <Icon name="mark" size={20} />
          </span>
          <span className="brand__label">{t('plugin.title')}</span>
        </a>

        <form className="search" role="search" onSubmit={submit}>
          <span className="search__icon">
            <Icon name="search" size={14} />
          </span>
          <input
            className="search__input"
            type="search"
            value={term}
            onChange={(event) => {
              const next = event.target.value;
              setTerm(next);
              if (activeRoute === 'home') emitSearch(next);
            }}
            placeholder={t('topbar.search.placeholder')}
            aria-label={t('topbar.search.aria')}
          />
        </form>

        <nav className="topbar__nav">
          <a
            className={`topbar__link topbar__link--hide-sm ${activeRoute === 'home' ? 'topbar__link--active' : ''}`}
            href="#/"
            aria-current={activeRoute === 'home' ? 'page' : undefined}
          >
            {t('topbar.nav.repos')}
          </a>
          <button
            className={`topbar__link topbar__link--icon ${activeRoute === 'searchAll' ? 'topbar__link--active' : ''}`}
            type="button"
            onClick={() => router.navigate(searchAllPath(term.trim()))}
            title={t('searchAll.title')}
            aria-label={t('searchAll.title')}
            aria-current={activeRoute === 'searchAll' ? 'page' : undefined}
          >
            <Icon name="search" size={14} />
            <span className="topbar__link-label">{t('topbar.nav.searchAll')}</span>
          </button>
          <button
            className="topbar__link topbar__link--icon"
            type="button"
            onClick={onOpenPalette}
            title={t('palette.open')}
            aria-label={t('palette.open')}
          >
            <kbd className="kbd">{IS_MAC ? '⌘ K' : 'Ctrl K'}</kbd>
          </button>
          <button
            className="topbar__link topbar__link--icon"
            type="button"
            onClick={onToggleTheme}
            title={theme === 'dark' ? t('topbar.theme.light') : t('topbar.theme.dark')}
            aria-label={t('topbar.theme.aria')}
          >
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={16} />
          </button>
          <a
            href="#/user"
            className="topbar__avatar"
            title={session ? t('topbar.profile.title', { name: session.user.name }) : t('topbar.profile.fallbackTitle')}
            aria-label={t('topbar.profile.aria')}
          >
            <Avatar name={session?.user.name ?? 'GravityHub'} size={28} />
          </a>
        </nav>
      </div>
    </header>
  );
}
