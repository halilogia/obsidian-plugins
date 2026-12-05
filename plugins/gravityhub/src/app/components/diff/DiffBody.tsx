import { useEffect, useMemo, useRef, useState } from 'react';
import { t } from '../../../i18n';
import { useRouter } from '../../lib/ports';
import { commitPath, hrefFor } from '../../lib/router';
import type { DiffFile } from '../../lib/types';
import { parsePatch } from './patch';
import { buildWordMarks } from './wordDiff';

const COPY_FEEDBACK_MS = 1500;

interface DiffBodyProps {
  file: DiffFile;
  /** New-line number to mark, or null when this file is not the deep-link target. */
  focusLine: number | null;
  repoId: string | null;
  sha: string | null;
  branch: string | null;
}

export function DiffBody({ file, focusLine, repoId, sha, branch }: DiffBodyProps) {
  const router = useRouter();
  const rows = useMemo(() => parsePatch(file.patch), [file.patch]);
  const marks = useMemo(() => buildWordMarks(rows), [rows]);
  const [copiedLine, setCopiedLine] = useState<number | null>(null);
  const timer = useRef<number | null>(null);
  const scroller = useRef<HTMLDivElement | null>(null);
  const targetRow = useRef<HTMLTableRowElement | null>(null);
  /** Scroll happens once per target line, not on every re-render. */
  const scrolledFor = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  // The row lives inside its own scroll box, so centring it there leaves the
  // surrounding page where the reader left it.
  useEffect(() => {
    if (focusLine === null || scrolledFor.current === focusLine) return;
    const view = scroller.current;
    const row = targetRow.current;
    if (!view || !row) return;
    const offset = row.getBoundingClientRect().top - view.getBoundingClientRect().top;
    view.scrollTop = Math.max(0, view.scrollTop + offset - (view.clientHeight - row.offsetHeight) / 2);
    scrolledFor.current = focusLine;
  }, [focusLine, rows]);

  if (file.binary || rows.length === 0) {
    return <div className="empty">{t('diff.none')}</div>;
  }

  /** Permalinks need a commit and a repository; without them the numbers stay plain text. */
  const canLink = repoId !== null && sha !== null;

  const copyLine = (number: number): void => {
    if (repoId === null || sha === null) return;
    const target = commitPath(repoId, sha, branch, file.path, number);
    router.navigate(target);
    const write = async (): Promise<void> => {
      try {
        await navigator.clipboard.writeText(hrefFor(target));
        setCopiedLine(number);
        if (timer.current !== null) window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setCopiedLine(null), COPY_FEEDBACK_MS);
      } catch (error) {
        console.warn('[gravityhub] diff line link copy failed:', error);
        setCopiedLine(null);
      }
    };
    void write();
  };

  return (
    <div className="diff-body" ref={scroller}>
      <table className="diff-table">
        <tbody>
          {rows.map((row, index) => {
            const newNo = row.newNo;
            const isTarget = focusLine !== null && newNo === focusLine;

            const classes = [
              'diff-line',
              row.type === 'add'
                ? 'diff-line--add'
                : row.type === 'del'
                  ? 'diff-line--del'
                  : row.type === 'hunk'
                    ? 'diff-line--hunk'
                    : row.type === 'meta'
                      ? 'diff-line--meta'
                      : null,
              isTarget ? 'diff-line--target' : null,
            ]
              .filter(Boolean)
              .join(' ');

            const sign = row.type === 'add' ? '+' : row.type === 'del' ? '−' : '';
            const marked = marks.get(index);

            return (
              <tr
                key={`${index}-${row.text.slice(0, 12)}`}
                className={classes}
                ref={isTarget ? targetRow : undefined}
              >
                <td className="ln">{row.oldNo ?? ''}</td>
                <td className="ln">
                  {newNo !== null && canLink ? (
                    <button
                      type="button"
                      className="diff-ln-btn"
                      title={t('diff.copyLink')}
                      aria-label={t('diff.copyLink')}
                      aria-current={isTarget ? 'true' : undefined}
                      onClick={() => copyLine(newNo)}
                    >
                      {copiedLine === newNo ? '✓' : newNo}
                    </button>
                  ) : (
                    (newNo ?? '')
                  )}
                </td>
                <td className="sign">{sign}</td>
                {marked === undefined ? (
                  <td>{row.text || ' '}</td>
                ) : (
                  <td dangerouslySetInnerHTML={{ __html: marked || ' ' }} />
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
