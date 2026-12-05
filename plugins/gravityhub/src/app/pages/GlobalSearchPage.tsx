import { Fragment, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Icon } from '../components/Icon';
import { t } from '../../i18n';
import { useClient, useRouter } from '../lib/ports';
import { blobPath, hrefFor, repoPath, searchAllPath } from '../lib/router';
import type { SearchGroup } from '../lib/types';

const MIN_CHARS = 2;
const DEBOUNCE_MS = 300;
/** Repo groups rendered before the "show more" step. */
const REPO_PAGE = 8;
/** Hits rendered per repo on first paint. */
const HIT_PAGE = 5;
/** Extra hits revealed per repo when its own "show more" is used. */
const HIT_STEP = 20;

type SearchState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; groups: SearchGroup[] };

interface Segment {
  value: string;
  hit: boolean;
}

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

let cachedNeedle = '';
let cachedSourceRegex: RegExp | null = null;

function getNeedleRegex(needle: string): RegExp {
  if (needle !== cachedNeedle || !cachedSourceRegex) {
    cachedNeedle = needle;
    cachedSourceRegex = new RegExp(escapeRegExp(needle), 'gi');
  }
  cachedSourceRegex.lastIndex = 0;
  return cachedSourceRegex;
}

/** Splits one line into plain and matched parts. React escapes the text; no raw HTML is built. */
function segments(text: string, needle: string): Segment[] {
  if (!needle) return [{ value: text, hit: false }];

  const pattern = getNeedleRegex(needle);
  const parts: Segment[] = [];
  let cursor = 0;

  for (let match = pattern.exec(text); match; match = pattern.exec(text)) {
    if (match.index > cursor) parts.push({ value: text.slice(cursor, match.index), hit: false });
    parts.push({ value: match[0], hit: true });
    cursor = match.index + match[0].length;
    if (match[0].length === 0) pattern.lastIndex += 1;
  }

  if (parts.length === 0) return [{ value: text, hit: false }];
  if (cursor < text.length) parts.push({ value: text.slice(cursor), hit: false });
  return parts;
}

function Highlighted({ text, query }: { text: string; query: string }) {
  return (
    <>
      {segments(text, query).map((part, index) => (
        <Fragment key={index}>
          {part.hit ? <mark className="global-search-hit__mark">{part.value}</mark> : part.value}
        </Fragment>
      ))}
    </>
  );
}

export function GlobalSearchPage({ query }: { query: string }) {
  const client = useClient();
  const router = useRouter();

  const [term, setTerm] = useState(query);
  const [state, setState] = useState<SearchState>({ status: 'idle' });
  /** How many repo groups are on screen; reset for every new query. */
  const [repoLimit, setRepoLimit] = useState(REPO_PAGE);
  /** Per-repo hit budget; missing entries fall back to HIT_PAGE. Reset per query. */
  const [hitLimits, setHitLimits] = useState<Record<string, number>>({});
  /** Bumped on every new query and on unmount, so stale responses never land. */
  const ticketRef = useRef(0);

  useEffect(() => {
    setTerm(query);
  }, [query]);

  /** The URL stays the source of truth: typing only re-navigates after a pause. */
  useEffect(() => {
    const next = term.trim();
    if (next === query) return;

    const handle = window.setTimeout(() => router.navigate(searchAllPath(next)), DEBOUNCE_MS);
    return () => window.clearTimeout(handle);
  }, [query, router, term]);

  useEffect(() => {
    const needle = query.trim();

    setRepoLimit(REPO_PAGE);
    setHitLimits({});

    if (needle.length < MIN_CHARS) {
      ticketRef.current += 1;
      setState({ status: 'idle' });
      return;
    }

    const ticket = ++ticketRef.current;
    setState({ status: 'loading' });

    void client
      .searchAll(needle)
      .then((groups) => {
        if (ticket !== ticketRef.current) return;
        setState({ status: 'ready', groups });
      })
      .catch((error: unknown) => {
        if (ticket !== ticketRef.current) return;
        console.warn('[gravityhub] global search failed:', error);
        setState({ status: 'error' });
      });

    return () => {
      ticketRef.current += 1;
    };
  }, [client, query]);

  const groups = useMemo(
    () => (state.status === 'ready' ? state.groups.filter((group) => group.hits.length > 0) : []),
    [state],
  );
  const total = useMemo(() => groups.reduce((sum, group) => sum + group.hits.length, 0), [groups]);
  /** Only the first repoLimit groups reach the DOM. */
  const visibleGroups = useMemo(() => groups.slice(0, repoLimit), [groups, repoLimit]);
  const shown = useMemo(
    () =>
      visibleGroups.reduce(
        (sum, group) => sum + Math.min(hitLimits[group.repoId] ?? HIT_PAGE, group.hits.length),
        0,
      ),
    [hitLimits, visibleGroups],
  );
  const needle = query.trim();

  const submit = (event: FormEvent): void => {
    event.preventDefault();
    const next = term.trim();
    if (next === query) return;
    router.navigate(searchAllPath(next));
  };

  const openRepo = (repoId: string): void => {
    router.navigate(repoPath(repoId));
  };

  const revealHits = (repoId: string, current: number): void => {
    setHitLimits((prev) => ({ ...prev, [repoId]: current + HIT_STEP }));
  };

  return (
    <section className="global-search">
      <form className="global-search-form" role="search" onSubmit={submit}>
        <span className="global-search-form__icon" aria-hidden="true">
          <Icon name="search" size={16} />
        </span>
        <input
          type="search"
          className="global-search-form__input"
          value={term}
          placeholder={t('searchAll.placeholder')}
          aria-label={t('searchAll.title')}
          autoComplete="off"
          spellCheck={false}
          onChange={(event) => setTerm(event.target.value)}
        />
      </form>

      <div className="global-search-meta" role="status" aria-live="polite">
        {state.status === 'loading' ? t('panel.loading') : null}
        {state.status === 'ready' && total > 0 ? (
          <span className="global-search-count">
            {t('searchAll.showing', { shown, total })} {t('searchAll.results')}
          </span>
        ) : null}
      </div>

      {state.status === 'idle' ? <div className="empty">{t('searchAll.minChars')}</div> : null}

      {state.status === 'error' ? <div className="error-box">{t('panel.error')}</div> : null}

      {state.status === 'ready' && total === 0 ? <div className="empty">{t('searchAll.empty')}</div> : null}

      {state.status === 'ready' && total > 0 ? (
        <div className="global-search-results">
          {visibleGroups.map((group) => {
            const target = repoPath(group.repoId);
            const limit = hitLimits[group.repoId] ?? HIT_PAGE;
            const visibleHits = group.hits.slice(0, limit);

            return (
              <article className="global-search-group" key={group.repoId}>
                <h3 className="global-search-group__head">
                  <a
                    className="global-search-group__repo"
                    href={hrefFor(target)}
                    title={group.repoId}
                    onClick={(event) => {
                      event.preventDefault();
                      openRepo(group.repoId);
                    }}
                  >
                    <Icon name="repo" size={14} />
                    <span className="global-search-group__name">{group.repoName}</span>
                    <span className="global-search-group__id">{group.repoId}</span>
                  </a>
                  <span className="global-search-group__count">{group.hits.length}</span>
                </h3>

                <ul className="global-search-hits">
                  {visibleHits.map((hit, index) => (
                    <li key={`${hit.path}:${hit.line}:${index}`}>
                      <button
                        type="button"
                        className="global-search-hit"
                        title={`${hit.path}:${hit.line}`}
                        onClick={() => router.navigate(blobPath(group.repoId, hit.path, null, hit.line))}
                      >
                        <span className="global-search-hit__loc">
                          {hit.path}:{hit.line}
                        </span>
                        <span className="global-search-hit__text">
                          <Highlighted text={hit.text} query={needle} />
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>

                {limit < group.hits.length ? (
                  <button
                    type="button"
                    className="global-search-more"
                    onClick={() => revealHits(group.repoId, limit)}
                  >
                    {t('searchAll.more')}
                    <span className="global-search-more__count">
                      {limit}/{group.hits.length}
                    </span>
                  </button>
                ) : null}
              </article>
            );
          })}

          {repoLimit < groups.length ? (
            <button
              type="button"
              className="global-search-more global-search-more--block"
              onClick={() => setRepoLimit((prev) => prev + REPO_PAGE)}
            >
              {t('searchAll.more')}
              <span className="global-search-more__count">
                {visibleGroups.length}/{groups.length}
              </span>
            </button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
