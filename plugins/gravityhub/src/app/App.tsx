import { useCallback, useEffect, useRef, useState } from 'react';
import { CommandPalette } from './components/CommandPalette';
import { TopBar } from './components/TopBar';
import { CommitPage } from './pages/CommitPage';
import { FileView } from './pages/FileView';
import { HomePage } from './pages/HomePage';
import { GlobalSearchPage } from './pages/GlobalSearchPage';
import { ProfilePage } from './pages/ProfilePage';
import { RepoPage } from './pages/RepoPage';
import { onLangChange, t } from '../i18n';
import { ClientContext, RouterContext, useActiveRoute, type RepoClient, type RouterPort } from './lib/ports';
import { applyTheme, readTheme, type Theme } from './lib/theme';
import { useAsync } from './lib/use-async';
import type { Session } from './lib/types';

interface Props {
  client: RepoClient;
  router: RouterPort;
}

export function App({ client, router }: Props) {
  const [theme, setTheme] = useState<Theme>(() => readTheme());
  const [, setLangTick] = useState(0);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const route = useActiveRoute(router);
  const session = useAsync<Session>(() => client.session(), [client]);
  const rootRef = useRef<HTMLDivElement | null>(null);
  /** Identity of the rendered page; line/file query params must not re-scroll it. */
  const pageKey =
    route.kind === 'repo'
      ? `repo:${route.id}:${route.tab}`
      : route.kind === 'tree'
        ? `tree:${route.id}:${route.path}`
        : route.kind === 'blob'
          ? `blob:${route.id}:${route.path}`
          : route.kind === 'commit'
            ? `commit:${route.id}:${route.sha}`
            : route.kind === 'searchAll'
              ? 'searchAll'
              : route.kind;

  useEffect(() => {
    rootRef.current?.scrollTo({ top: 0, left: 0 });
  }, [pageKey]);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
      if (event.key.toLowerCase() !== 'k') return;

      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return;

      event.preventDefault();
      event.stopPropagation();
      setPaletteOpen((value) => !value);
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, []);

  /** Language switches mutate a module-level table; bumping state re-renders the whole tree. */
  useEffect(() => onLangChange(() => setLangTick((value) => value + 1)), []);

  const toggleTheme = useCallback(
    (): void => setTheme((current) => (current === 'dark' ? 'light' : 'dark')),
    [],
  );
  const openPalette = useCallback((): void => setPaletteOpen(true), []);
  const closePalette = useCallback((): void => setPaletteOpen(false), []);

  const paletteRoute =
    route.kind === 'repo' || route.kind === 'tree' || route.kind === 'blob' || route.kind === 'commit'
      ? route
      : null;

  return (
    <ClientContext.Provider value={client}>
      <RouterContext.Provider value={router}>
        <div className="gravityhub-root" ref={rootRef}>
          <TopBar
            session={session.data}
            theme={theme}
            activeRoute={route.kind}
            onToggleTheme={toggleTheme}
            onOpenPalette={openPalette}
          />
          <main>
            {route.kind === 'home' ? <HomePage session={session.data} /> : null}
            {route.kind === 'user' ? <ProfilePage session={session.data} /> : null}
            {route.kind === 'searchAll' ? (
              <div className="container">
                <GlobalSearchPage query={route.query} />
              </div>
            ) : null}
            {route.kind === 'repo' || route.kind === 'tree' ? (
              <RepoPage
                id={route.id}
                path={route.kind === 'tree' ? route.path : ''}
                branch={route.ref}
                tab={route.kind === 'tree' ? 'code' : route.tab}
                onOpenPalette={openPalette}
              />
            ) : null}
            {route.kind === 'blob' ? (
              <FileView id={route.id} path={route.path} branch={route.ref} line={route.line} />
            ) : null}
            {route.kind === 'commit' ? (
              <CommitPage
                id={route.id}
                sha={route.sha}
                branch={route.ref}
                file={route.file}
                line={route.line}
              />
            ) : null}
            {route.kind === 'unknown' ? (
              <div className="container" style={{ paddingTop: 24 }}>
                <div className="empty">
                  {t('app.notFound')} <a href="#/">{t('app.notFound.back')}</a>
                </div>
              </div>
            ) : null}
          </main>
          <CommandPalette
            open={paletteOpen}
            onClose={closePalette}
            repoId={paletteRoute?.id ?? null}
            branch={paletteRoute?.ref ?? null}
          />
        </div>
      </RouterContext.Provider>
    </ClientContext.Provider>
  );
}
