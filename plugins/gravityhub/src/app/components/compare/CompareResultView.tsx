import { useMemo } from 'react';
import { t } from '../../../i18n';
import { formatNumber, timeAgo } from '../../lib/format';
import type { CompareResult, DiffFile } from '../../lib/types';
import { DiffView } from '../DiffView';
import { Icon } from '../Icon';
import type { MergeOutcome } from './useCompare';

interface Props {
  result: CompareResult;
  branch: string | null;
  canMerge: boolean;
  merging: boolean;
  mergeConfirm: boolean;
  mergeOutcome: MergeOutcome | null;
  onMerge: (head: string) => void;
}

export function CompareResultView({
  result,
  branch,
  canMerge,
  merging,
  mergeConfirm,
  mergeOutcome,
  onMerge,
}: Props) {
  const diffFiles = useMemo<DiffFile[]>(
    () => result.files.map((file) => ({ ...file, truncated: false })),
    [result.files],
  );

  const empty = result.commits.length === 0 && diffFiles.length === 0;

  return (
    <div className="compare-result">
      <div className="compare-summary">
        <span className="compare-summary__item">
          <Icon name="commit" size={14} />
          <strong>{formatNumber(result.commits.length)}</strong>
          {t('compare.commits')}
        </span>
        <span className="compare-summary__item">
          <Icon name="file" size={14} />
          <strong>{formatNumber(diffFiles.length)}</strong>
          {t('compare.files')}
        </span>
        <span className="compare-summary__stats">
          <span className="additions">+{formatNumber(result.additions)}</span>
          <span className="deletions">−{formatNumber(result.deletions)}</span>
        </span>
        <span className="compare-summary__range">
          {result.base} … {result.head}
        </span>
      </div>

      {empty ? (
        <div className="empty">{t('compare.empty')}</div>
      ) : (
        <>
          {canMerge && result.head !== result.base ? (
            <div className="compare-merge">
              <button
                type="button"
                className={`btn btn--sm ${mergeConfirm ? 'btn--primary' : ''}`}
                disabled={merging}
                onClick={() => onMerge(result.head)}
                title={t('compare.checkoutHint', { target: branch ?? result.base })}
              >
                <Icon name="branch" size={14} />
                {merging
                  ? t('compare.merging')
                  : mergeConfirm
                    ? t('compare.mergeConfirm')
                    : `${t('compare.merge')} (${result.head})`}
              </button>
              <span className="muted" style={{ fontSize: 12 }}>
                {t('compare.checkoutHint', { target: branch ?? result.base })}
              </span>
            </div>
          ) : null}

          {mergeOutcome ? (
            <div className={mergeOutcome.ok ? 'notice' : 'error-box'} role={mergeOutcome.ok ? 'status' : 'alert'}>
              <Icon name={mergeOutcome.ok ? 'check' : 'shield'} size={16} />
              <span style={{ fontSize: 12 }}>
                {mergeOutcome.ok ? t('compare.merged') : t('compare.mergeFailed')}
                {mergeOutcome.conflicts && mergeOutcome.conflicts.length > 0 ? (
                  <span className="mono" style={{ display: 'block', marginTop: 4 }}>
                    {t('compare.conflicts')}: {mergeOutcome.conflicts.join(', ')}
                  </span>
                ) : null}
                {mergeOutcome.detail ? (
                  <span
                    className="mono"
                    style={{ display: 'block', marginTop: 4, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}
                  >
                    {mergeOutcome.detail}
                  </span>
                ) : null}
              </span>
            </div>
          ) : null}

          {result.commits.length > 0 ? (
            <div className="compare-commits">
              {result.commits.map((commit) => (
                <div className="compare-commit" key={commit.sha}>
                  <span className="compare-commit__sha" title={commit.sha}>
                    {commit.shortSha}
                  </span>
                  <div className="compare-commit__main">
                    <span className="compare-commit__subject">{commit.subject}</span>
                    <span className="compare-commit__meta">
                      {commit.author} · <span title={commit.date}>{timeAgo(commit.date)}</span>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          {diffFiles.length > 0 ? (
            <div className="compare-diff">
              <DiffView files={diffFiles} />
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
