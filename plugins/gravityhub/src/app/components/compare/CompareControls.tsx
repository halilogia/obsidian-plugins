import { t } from '../../../i18n';
import { Icon } from '../Icon';

interface Props {
  options: string[];
  base: string;
  head: string;
  loading: boolean;
  onBaseChange: (value: string) => void;
  onHeadChange: (value: string) => void;
  onSwap: () => void;
  onRun: () => void;
}

export function CompareControls({
  options,
  base,
  head,
  loading,
  onBaseChange,
  onHeadChange,
  onSwap,
  onRun,
}: Props) {
  return (
    <div className="compare-controls">
      <label className="compare-field">
        <span className="compare-field__label">{t('compare.base')}</span>
        <select
          className="compare-select"
          value={base}
          disabled={options.length === 0}
          onChange={(event) => onBaseChange(event.target.value)}
        >
          {options.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
      </label>

      <button
        type="button"
        className="compare-swap"
        onClick={onSwap}
        disabled={!base || !head}
        title={t('compare.base') + ' ⇄ ' + t('compare.head')}
        aria-label={t('compare.base') + ' ⇄ ' + t('compare.head')}
      >
        ⇄
      </button>

      <label className="compare-field">
        <span className="compare-field__label">{t('compare.head')}</span>
        <select
          className="compare-select"
          value={head}
          disabled={options.length === 0}
          onChange={(event) => onHeadChange(event.target.value)}
        >
          {options.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
      </label>

      <button type="button" className="btn compare-run" onClick={onRun} disabled={loading || !base || !head}>
        <Icon name="sync" size={14} />
        {loading ? t('panel.loading') : t('compare.run')}
      </button>

      {base && head ? (
        <span className="compare-swap__range" title={`${base}..${head}`}>
          {base}..{head}
        </span>
      ) : null}
    </div>
  );
}
