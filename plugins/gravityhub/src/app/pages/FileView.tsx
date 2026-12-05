import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { BlameView } from '../components/BlameView';
import { FileHistory } from '../components/FileHistory';
import { Icon } from '../components/Icon';
import { Markdown } from '../components/Markdown';
import { t } from '../../i18n';
import { formatBytes } from '../lib/format';
import { highlightLine } from '../lib/highlight';
import { useClient, useRouter } from '../lib/ports';
import { blobPath, hrefFor, repoPath } from '../lib/router';
import { useAsync } from '../lib/use-async';
import type { BlobPayload } from '../lib/types';

const MAX_RENDERED_LINES = 5000;
const COPY_FEEDBACK_MS = 1500;

interface CodeViewProps {
  repoId: string;
  path: string;
  branch: string | null;
  text: string;
  language: string | null;
  /** Line from `?line=N`; scrolled into view and marked once per change. */
  targetLine: number | null;
}

/** Highlighting returns escaped markup, so the inner HTML is safe here. */
const CodeView = memo(function CodeView({ repoId, path, branch, text, language, targetLine }: CodeViewProps) {
  const router = useRouter();
  const [copiedLine, setCopiedLine] = useState<number | null>(null);
  const timer = useRef<number | null>(null);
  const scroller = useRef<HTMLDivElement | null>(null);
  const targetRow = useRef<HTMLTableRowElement | null>(null);

  const lines = useMemo(() => {
    const all = text.split('\n').slice(0, MAX_RENDERED_LINES);
    return all.map((line) => highlightLine(line, language));
  }, [text, language]);

  /** Without a rendered row there is nothing to mark, so oversized targets fall through. */
  const active = targetLine !== null && targetLine >= 1 && targetLine <= lines.length ? targetLine : null;

  useEffect(() => {
    if (active === null) return;
    const view = scroller.current;
    const row = targetRow.current;
    if (!view || !row) return;
    const offset = row.getBoundingClientRect().top - view.getBoundingClientRect().top;
    view.scrollTop = Math.max(0, view.scrollTop + offset - (view.clientHeight - row.offsetHeight) / 2);
  }, [active, text]);

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  const copyLine = (number: number): void => {
    const target = blobPath(repoId, path, branch, number);
    const write = async (): Promise<void> => {
      try {
        await navigator.clipboard.writeText(hrefFor(target));
        setCopiedLine(number);
        if (timer.current !== null) window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setCopiedLine(null), COPY_FEEDBACK_MS);
      } catch {
        setCopiedLine(null);
      }
    };
    void write();
    router.navigate(target);
  };

  return (
    <div className="code-view" ref={scroller}>
      <table className="code-table">
        <tbody>
          {lines.map((line, index) => {
            const number = index + 1;
            const isTarget = number === active;
            return (
              <tr key={index} ref={isTarget ? targetRow : undefined} className={isTarget ? 'code-line--target' : undefined}>
                <td className="ln">
                  <button
                    type="button"
                    className="ln-btn"
                    title={`${t('common.line')} ${number}`}
                    aria-label={`${t('common.copy')} — ${number}`}
                    aria-current={isTarget ? 'true' : undefined}
                    onClick={() => copyLine(number)}
                  >
                    {copiedLine === number ? '✓' : number}
                  </button>
                </td>
                <td dangerouslySetInnerHTML={{ __html: line || ' ' }} />
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
});

export function FileView({ id, path, branch, line }: { id: string; path: string; branch: string | null; line: number | null }) {
  const client = useClient();
  const [panel, setPanel] = useState<'none' | 'blame' | 'history'>('none');
  const blob = useAsync<BlobPayload>(() => client.blob(id, path, branch), [id, path, branch, client]);
  const isImage = /\.(png|jpe?g|gif|webp|svg|bmp|ico|avif)$/i.test(path);
  const asset = useAsync<string | null>(
    () => (isImage && client.readAsset ? client.readAsset(id, path) : Promise.resolve(null)),
    [id, path, client, isImage],
  );
  const rawUrl = client.rawUrl(id, path);
  const isMarkdown = /\.(md|markdown)$/i.test(path);
  const data = blob.data;
  /** Blame and history need a readable text file, not a binary or a truncated payload. */
  const canInspect = Boolean(data && !data.binary && data.text !== null);

  const togglePanel = (next: 'blame' | 'history'): void => {
    setPanel((current) => (current === next ? 'none' : next));
  };

  if (blob.error) {
    return (
      <div className="container" style={{ paddingTop: 24 }}>
        <div className="error-box" role="alert">
          <Icon name="shield" size={16} />
          <span style={{ flex: 1 }}>{blob.error}</span>
          <button type="button" className="btn btn--sm" onClick={() => blob.reload()}>
            <Icon name="sync" size={14} />
            {t('common.retry')}
          </button>
        </div>
        <p className="state-actions">
          <a href={`#${repoPath(id)}`} className="back-link">
            <Icon name="arrowLeft" size={14} />
            {t('common.backToRepo')}
          </a>
        </p>
      </div>
    );
  }

  return (
    <div className="container">
      <div style={{ padding: '20px 0 12px' }}>
        <a className="back-link" href={`#${repoPath(id, branch)}`}>
          <Icon name="arrowLeft" size={14} />
          {id.split('/').pop()}
        </a>
      </div>

      <div className="toolbar" style={{ borderBottom: '1px solid var(--border)', borderRadius: 6, marginBottom: 0 }}>
        <span className="file-name">
          <Icon name="file" size={16} />
          {path}
        </span>
        {data?.language ? <span className="pill">{data.language}</span> : null}
        <span className="muted" style={{ fontSize: 12 }}>
          {data ? formatBytes(data.size) : ''}
        </span>
        <button
          type="button"
          className="btn btn--sm blame-toggle"
          aria-pressed={panel === 'blame'}
          aria-label={panel === 'blame' ? t('blame.close') : t('blame.open')}
          disabled={!canInspect}
          onClick={() => togglePanel('blame')}
        >
          <Icon name="commit" size={14} />
          {t('blame.open')}
        </button>
        <button
          type="button"
          className="btn btn--sm history-toggle"
          aria-pressed={panel === 'history'}
          disabled={!canInspect}
          onClick={() => togglePanel('history')}
        >
          <Icon name="clock" size={14} />
          {t('history.title')}
        </button>
        {rawUrl ? (
          <a className="btn btn--sm" style={{ marginLeft: 'auto' }} href={rawUrl} target="_blank" rel="noreferrer">
            {t('file.raw')}
          </a>
        ) : null}
        {client.openExternally ? (
          <button
            type="button"
            className="btn btn--sm"
            style={rawUrl ? undefined : { marginLeft: 'auto' }}
            onClick={() => {
              void client.openExternally?.(id, path);
            }}
          >
            <Icon name="file" size={14} />
            {t('file.openExternal')}
          </button>
        ) : null}
      </div>

      {blob.loading ? (
        <div className="skeleton" style={{ height: 240, marginTop: 8 }} />
      ) : !data ? null : panel === 'blame' && canInspect ? (
        <BlameView repoId={id} path={path} branch={branch} />
      ) : panel === 'history' && canInspect ? (
        <FileHistory repoId={id} path={path} branch={branch} />
      ) : data.truncated ? (
        <div className="notice" style={{ marginTop: 12 }}>
          {t('file.tooLarge', { size: formatBytes(data.size) })}
        </div>
      ) : isImage && asset.data ? (
        <figure className="image-preview">
          <img src={asset.data} alt={path} />
          <figcaption className="muted">{t('file.image')}</figcaption>
        </figure>
      ) : data.binary ? (
        <div className="box" style={{ borderTopLeftRadius: 0, borderTopRightRadius: 0 }}>
          <div className="binary-note">
            <Icon name="file" size={24} />
            <span>{isImage && asset.error ? t('file.assetMissing') : t('file.binary')}</span>
          </div>
        </div>
      ) : isMarkdown && data.text !== null ? (
        <div className="box" style={{ borderTopLeftRadius: 0, borderTopRightRadius: 0, borderTop: 'none' }}>
          <Markdown markdown={data.text} repoId={id} baseDir={path.replace(/\/[^/]*$/, '')} />
        </div>
      ) : data.text !== null ? (
        <CodeView repoId={id} path={path} branch={branch} text={data.text} language={data.language} targetLine={line} />
      ) : null}
    </div>
  );
}
