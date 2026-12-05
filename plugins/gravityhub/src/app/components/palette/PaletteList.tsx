import type { RefObject } from 'react';
import { t } from '../../../i18n';
import { Icon } from '../Icon';
import type { PaletteEntry, PaletteRow } from './search';

interface Props {
  rows: PaletteRow[];
  active: number;
  listRef: RefObject<HTMLDivElement>;
  onHover: (index: number) => void;
  onChoose: (entry: PaletteEntry) => void;
}

export function PaletteList({ rows, active, listRef, onHover, onChoose }: Props) {
  return (
    <div
      className="palette__list"
      id="gravityhub-palette-list"
      role="listbox"
      aria-label={t('palette.title')}
      ref={listRef}
    >
      {rows.length === 0 ? (
        <div className="palette__empty">{t('palette.empty')}</div>
      ) : (
        rows.map((row) =>
          row.type === 'group' ? (
            <div className="palette__group" role="presentation" key={row.key}>
              {row.label}
            </div>
          ) : (
            <div
              key={row.key}
              id={`gravityhub-palette-option-${row.index}`}
              className={row.index === active ? 'palette__item palette__item--active' : 'palette__item'}
              role="option"
              aria-selected={row.index === active}
              data-index={row.index}
              onMouseEnter={() => onHover(row.index)}
              onClick={() => onChoose(row.item)}
            >
              <span className="palette__icon">
                <Icon name={row.item.kind === 'repo' ? 'repo' : 'file'} size={14} />
              </span>
              <span className="palette__name">{row.item.label}</span>
              <span className="palette__detail">{row.item.detail}</span>
            </div>
          ),
        )
      )}
    </div>
  );
}
