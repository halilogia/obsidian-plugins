import { t } from '../../i18n';
import { Icon } from './Icon';
import { CompareControls } from './compare/CompareControls';
import { CompareResultView } from './compare/CompareResultView';
import { useCompare } from './compare/useCompare';

interface Props {
  repoId: string;
  branch: string | null;
  branches: string[];
}

export function ComparePanel({ repoId, branch, branches }: Props) {
  const {
    canMerge,
    options,
    base,
    head,
    changeBase,
    setHead,
    swap,
    run,
    result,
    error,
    loading,
    mergeConfirm,
    merging,
    mergeOutcome,
    handleMerge,
  } = useCompare(repoId, branch, branches);

  return (
    <section className="compare-panel">
      <header className="compare-head">
        <Icon name="branch" size={14} />
        <h3 className="compare-head__title">{t('compare.title')}</h3>
      </header>

      <CompareControls
        options={options}
        base={base}
        head={head}
        loading={loading}
        onBaseChange={changeBase}
        onHeadChange={setHead}
        onSwap={swap}
        onRun={run}
      />

      {error ? (
        <div className="compare-error" role="alert">
          <Icon name="shield" size={16} />
          <span>{t('panel.error')}</span>
          <span className="compare-error__detail">{error}</span>
        </div>
      ) : null}

      {result && !error ? (
        <CompareResultView
          result={result}
          branch={branch}
          canMerge={canMerge}
          merging={merging}
          mergeConfirm={mergeConfirm}
          mergeOutcome={mergeOutcome}
          onMerge={(targetHead) => void handleMerge(targetHead)}
        />
      ) : null}
    </section>
  );
}
