import { useEffect, useRef, useState, type FormEvent } from 'react';
import { t } from '../../i18n';
import { useClient } from '../lib/ports';

/** Repository names must start with an alphanumeric character; dots, dashes, underscores and spaces are allowed after it. */
const NAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._ -]*$/;

interface Props {
  open: boolean;
  onClose: () => void;
  /** Called with the new repository id after the host created it. */
  onCreated: (id: string) => void;
}

export function CreateRepoDialog({ open, onClose, onCreated }: Props) {
  const client = useClient();
  const [name, setName] = useState('');
  const [group, setGroup] = useState('');
  const [description, setDescription] = useState('');
  const [initGit, setInitGit] = useState(true);
  const [busy, setBusy] = useState(false);
  /** Server message of the last failed attempt; `null` hides the error box. */
  const [failure, setFailure] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const busyRef = useRef(false);
  const alive = useRef(true);
  const returnFocus = useRef<Element | null>(null);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useEffect(() => {
    if (!open) return;

    returnFocus.current = document.activeElement;
    setName('');
    setGroup('');
    setDescription('');
    setInitGit(true);
    setFailure(null);
    setBusy(false);
    busyRef.current = false;

    const frame = window.requestAnimationFrame(() => inputRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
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
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      onClose();
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open, onClose]);

  const trimmedName = name.trim();
  const nameValid = NAME_PATTERN.test(trimmedName);
  const canSubmit = nameValid && !busy;

  const submit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (busyRef.current || !nameValid) return;

    const create = client.createRepo;
    if (!create) {
      setFailure('');
      return;
    }

    busyRef.current = true;
    setBusy(true);
    setFailure(null);

    const trimmedGroup = group.trim();
    const trimmedDescription = description.trim();

    try {
      const created = await create.call(client, {
        name: trimmedName,
        ...(trimmedGroup ? { group: trimmedGroup } : {}),
        ...(trimmedDescription ? { description: trimmedDescription } : {}),
        initGit,
      });
      if (!alive.current) return;
      onCreated(created.id);
    } catch (cause) {
      if (!alive.current) return;
      setFailure(cause instanceof Error ? cause.message : t('repo.createFailed'));
    } finally {
      busyRef.current = false;
      if (alive.current) setBusy(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className="create-repo-overlay"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="create-repo-panel" role="dialog" aria-modal="true" aria-labelledby="create-repo-title">
        <h2 className="create-repo-title" id="create-repo-title">
          {t('repo.createTitle')}
        </h2>

        <form className="create-repo-form" onSubmit={(event) => void submit(event)} aria-busy={busy}>
          <label className="create-repo-field">
            <span className="create-repo-label">{t('repo.namePlaceholder')}</span>
            <input
              ref={inputRef}
              className="create-repo-input"
              type="text"
              value={name}
              placeholder={t('repo.namePlaceholder')}
              autoComplete="off"
              spellCheck={false}
              maxLength={120}
              required
              disabled={busy}
              aria-invalid={trimmedName.length > 0 && !nameValid}
              onChange={(event) => setName(event.target.value)}
            />
          </label>

          <label className="create-repo-field">
            <span className="create-repo-label">{t('repo.groupPlaceholder')}</span>
            <input
              className="create-repo-input"
              type="text"
              value={group}
              placeholder={t('repo.groupPlaceholder')}
              autoComplete="off"
              spellCheck={false}
              maxLength={80}
              disabled={busy}
              onChange={(event) => setGroup(event.target.value)}
            />
          </label>

          <label className="create-repo-field">
            <span className="create-repo-label">{t('repo.descriptionPlaceholder')}</span>
            <textarea
              className="create-repo-input create-repo-textarea"
              value={description}
              placeholder={t('repo.descriptionPlaceholder')}
              rows={3}
              maxLength={400}
              disabled={busy}
              onChange={(event) => setDescription(event.target.value)}
            />
          </label>

          <label className="create-repo-check">
            <input
              type="checkbox"
              checked={initGit}
              disabled={busy}
              onChange={(event) => setInitGit(event.target.checked)}
            />
            <span>{t('repo.initGit')}</span>
          </label>

          {failure !== null ? (
            <div className="create-repo-error" role="alert">
              <span>{t('repo.createFailed')}</span>
              {failure ? <span className="create-repo-error__detail">{failure}</span> : null}
            </div>
          ) : null}

          <div className="create-repo-actions">
            <button type="button" className="btn" onClick={onClose} disabled={busy}>
              {t('repo.createCancel')}
            </button>
            <button type="submit" className="btn btn--primary" disabled={!canSubmit}>
              {t('repo.createSubmit')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
