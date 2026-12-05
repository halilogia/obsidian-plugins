import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from './Icon';
import { t } from '../../i18n';
import { useClient, useRouter } from '../lib/ports';
import { blobPath, hrefFor } from '../lib/router';
import type { SearchHit } from '../lib/types';

const MIN_CHARS = 2;
const DEBOUNCE_MS = 250;

interface Props {
  repoId: string;
  branch: string | null;
}

type SearchState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; hits: SearchHit[] };

interface FileGroup {
  path: string;
  hits: SearchHit[];
}

interface Segment {
  value: string;
  hit: boolean;
}

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Splits one line into plain and matched parts. React escapes the text; no raw HTML is built. */
function segments(text: string, needle: string): Segment[] {
  const pattern = new RegExp(escapeRegExp(needle), 'gi');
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
        <Fragment key={index}>{part.hit ? <mark className="search-hit__mark">{part.value}</mark> : part.value}</Fragment>
      ))}
    </>
  );
}

function groupByFile(hits: SearchHit[]): FileGroup[] {
  const groups = new Map<string, SearchHit[]>();

  for (const hit of hits) {
    const bucket = groups.get(hit.path);
    if (bucket) bucket.push(hit);
    else groups.set(hit.path, [hit]);
  }

  return [...groups.entries()].map(([path, fileHits]) => ({ path, hits: fileHits }));
}

export function SearchPanel({ repoId, branch }: Props) {
  const client = useClient();
  const router = useRouter();
  const [term, setTerm] = useState('');
  const [query, setQuery] = useState('');
  const [state, setState] = useState<SearchState>({ status: 'idle' });
  /** Bumped on every new query and on unmount, so stale responses never land. */
  const ticketRef = useRef(0);

  useEffect(() => {
    const handle = window.setTimeout(() => setQuery(term.trim()), DEBOUNCE_MS);
    return () => window.clearTimeout(handle);
  }, [term]);

  useEffect(() => {
    if (query.length < MIN_CHARS) {
      ticketRef.current += 1;
      setState({ status: 'idle' });
      return;
    }

    const ticket = ++ticketRef.current;
    setState({ status: 'loading' });

    void client
      .search(repoId, query, branch)
      .then((hits) => {
        if (ticket !== ticketRef.current) return;
        setState({ status: 'ready', hits });
      })
      .catch((error: unknown) => {
        if (ticket !== ticketRef.current) return;
        console.warn('[gravityhub] repo search failed:', error);
        setState({ status: 'error' });
      });

    return () => {
      ticketRef.current += 1;
    };
  }, [client, repoId, branch, query]);

  const groups = useMemo(() => (state.status === 'ready' ? groupByFile(state.hits) : []), [state]);
  const total = state.status === 'ready' ? state.hits.length : 0;

  const openFile = (path: string): void => {
    router.navigate(blobPath(repoId, path, branch));
  };

  return (
    <section className="search-panel">
      <div className="search-panel__bar">
        <span className="search-panel__icon" aria-hidden="true">
          <Icon name="search" size={16} />
        </span>
        <input
          type="search"
          className="search-panel__input"
          value={term}
          placeholder={t('search.placeholder')}
          aria-label={t('search.title')}
          autoComplete="off"
          spellCheck={false}
          onChange={(event) => setTerm(event.target.value)}
        />
      </div>

      <div className="search-panel__meta" role="status" aria-live="polite">
        {state.status === 'ready' && total > 0 ? `${total} ${t('search.results')}` : null}
        {state.status === 'loading' ? t('panel.loading') : null}
      </div>

      {state.status === 'idle' ? <div className="empty">{t('search.minChars')}</div> : null}

      {state.status === 'error' ? <div className="error-box">{t('panel.error')}</div> : null}

      {state.status === 'ready' && total === 0 ? <div className="empty">{t('search.empty')}</div> : null}

      {state.status === 'ready' && total > 0 ? (
        <div className="search-results">
          {groups.map((group) => {
            const target = blobPath(repoId, group.path, branch);

            return (
              <article className="search-group" key={group.path}>
                <h3 className="search-group__head">
                  <a
                    className="search-group__path"
                    href={hrefFor(target)}
                    title={group.path}
                    onClick={(event) => {
                      event.preventDefault();
                      openFile(group.path);
                    }}
                  >
                    <Icon name="file" size={14} />
                    <span className="search-group__name">{group.path}</span>
                  </a>
                  <span className="search-group__count">{group.hits.length}</span>
                </h3>
                <ul className="search-hits">
                  {group.hits.map((hit, index) => (
                    <li key={`${hit.line}:${index}`}>
                      <button
                        type="button"
                        className="search-hit"
                        title={group.path}
                        onClick={() => openFile(hit.path)}
                      >
                        <span className="search-hit__line">{hit.line}:</span>
                        <span className="search-hit__text">
                          <Highlighted text={hit.text} query={query} />
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      ) : null}
    </section>
  );
}
