import type { LanguageStat } from '../lib/types';
import { formatNumber } from '../lib/format';
import { t } from '../../i18n';

export function LanguageBar({ languages, showLegend = true }: { languages: LanguageStat[]; showLegend?: boolean }) {
  if (languages.length === 0) return <p className="muted" style={{ fontSize: 12 }}>{t('language.empty')}</p>;

  return (
    <div>
      <div className="language-bar" role="img" aria-label={t('language.aria')}>
        {languages.map((language) => (
          <span
            key={language.name}
            className="language-bar__part"
            style={{ width: `${language.percent}%`, background: language.color }}
            title={`${language.name} ${language.percent}%`}
          />
        ))}
      </div>
      {showLegend ? (
        <ul className="language-legend">
          {languages.slice(0, 5).map((language) => (
            <li key={language.name}>
              <span className="language-dot" style={{ background: language.color }} />
              <span>{language.name}</span>
              <span className="muted">{language.percent}%</span>
              <span className="muted">{t('language.files', { count: formatNumber(language.files) })}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
