import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { Icon } from './Icon';
import { t } from '../../i18n';
import { useRouter } from '../lib/ports';
import { blobPath, repoPath } from '../lib/router';
import { PaletteList } from './palette/PaletteList';
import { buildPaletteResults, buildPaletteRows, type PaletteEntry } from './palette/search';
import { usePaletteData } from './palette/usePaletteData';

const DEBOUNCE_MS = 150;

interface Props {
  open: boolean;
  onClose: () => void;
  /** Repo context of the active route; files are only searchable inside it. */
  repoId: string | null;
  branch: string | null;
}

export function CommandPalette({ open, onClose, repoId, branch }: Props) {
  const router = useRouter();
  const [term, setTerm] = useState('');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const returnFocus = useRef<Element | null>(null);
  const { repos, files } = usePaletteData(open, repoId, branch);

  useEffect(() => {
    const handle = window.setTimeout(() => setQuery(term.trim().toLowerCase()), DEBOUNCE_MS);
    return () => window.clearTimeout(handle);
  }, [term]);

  useEffect(() => {
    if (!open) return;
    returnFocus.current = document.activeElement;
    setTerm('');
    setQuery('');
    setSelected(0);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handle = window.requestAnimationFrame(() => inputRef.current?.focus());
    return () => window.cancelAnimationFrame(handle);
  }, [open]);

  useEffect(() => {
    if (open) return;
    const previous = returnFocus.current;
    if (previous instanceof HTMLElement) previous.focus();
    returnFocus.current = null;
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Tab') {
        // Single input + listbox: keep focus inside the dialog instead of tabbing into the page.
        event.preventDefault();
        inputRef.current?.focus();
        return;
      }
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      onClose();
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open, onClose]);

  const results = useMemo(
    () => (open ? buildPaletteResults(repos, files, repoId, query) : []),
    [open, files, query, repoId, repos],
  );

  const rows = useMemo(() => (open ? buildPaletteRows(results) : []), [open, results]);

  useEffect(() => {
    setSelected(0);
  }, [query]);

  const active = results.length > 0 ? Math.min(selected, results.length - 1) : -1;

  useEffect(() => {
    if (!open || active < 0) return;
    const node = listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    node?.scrollIntoView({ block: 'nearest' });
  }, [active, open]);

  const choose = (entry: PaletteEntry): void => {
    onClose();
    if (entry.kind === 'repo') {
      router.navigate(repoPath(entry.id));
      return;
    }
    router.navigate(blobPath(entry.id, entry.path, branch));
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (results.length === 0) return;
      setSelected((value) => (Math.min(value, results.length - 1) + 1) % results.length);
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (results.length === 0) return;
      setSelected((value) => (Math.min(value, results.length - 1) + results.length - 1) % results.length);
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      const entry = results[active];
      if (entry) choose(entry);
    }
  };

  if (!open) return null;

  return (
    <div
      className="palette-overlay"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="palette" role="dialog" aria-modal="true" aria-label={t('palette.title')}>
        <div className="palette__field">
          <Icon name="search" size={14} />
          <input
            ref={inputRef}
            className="palette__input"
            type="text"
            role="combobox"
            aria-label={t('palette.placeholder')}
            aria-expanded={results.length > 0}
            aria-controls="gravityhub-palette-list"
            aria-autocomplete="list"
            aria-activedescendant={active >= 0 ? `gravityhub-palette-option-${active}` : undefined}
            placeholder={t('palette.placeholder')}
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            onKeyDown={handleKeyDown}
          />
        </div>

        <PaletteList
          rows={rows}
          active={active}
          listRef={listRef}
          onHover={setSelected}
          onChoose={choose}
        />

        <div className="palette__hint">{t('palette.hint')}</div>
      </div>
    </div>
  );
}
