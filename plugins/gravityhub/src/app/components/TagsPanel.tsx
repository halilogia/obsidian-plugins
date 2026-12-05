import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Icon } from './Icon';
import { useAsync } from '../lib/use-async';
import { useClient } from '../lib/ports';
import { formatDate } from '../lib/format';
import { t } from '../../i18n';
import type { TagInfo, TagResult } from '../lib/types';

/** Same shape the core validates: starts alphanumeric, then letters, digits, dot, underscore, slash, dash. */
const TAG_NAME = /^[A-Za-z0-9][A-Za-z0-9._/-]*$/;

function clipOutput(value: string): string {
  return value.trim().split(/\r?\n/).slice(0, 4).join('\n');
}

export function TagsPanel({ repoId }: { repoId: string; branch: string | null }) {
  const client = useClient();
  const state = useAsync<TagInfo[]>(() => client.tags(repoId), [client, repoId]);

  const [composing, setComposing] = useState(false);
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<TagResult | null>(null);

  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const tags = useMemo<TagInfo[]>(() => state.data ?? [], [state.data]);
  const canCreate = typeof client.createTag === 'function';

  const trimmedName = name.trim();
  const invalidName = trimmedName.length > 0 && !TAG_NAME.test(trimmedName);
  const canSubmit = canCreate && trimmedName.length > 0 && !invalidName && !busy;

  const openForm = (): void => {
    setComposing(true);
    setName('');
    setMessage('');
    setOutcome(null);
  };

  const cancelForm = (): void => {
    setComposing(false);
    setName('');
    setMessage('');
  };

  const submit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const create = client.createTag;
    if (!create || !canSubmit) return;

    setBusy(true);
    setOutcome(null);
    try {
      const result = await create(repoId, { name: trimmedName, message: message.trim() || undefined });
      if (!alive.current) return;
      setOutcome(result);
      if (result.ok) {
        setComposing(false);
        setName('');
        setMessage('');
        state.reload();
      }
    } catch (cause) {
      if (!alive.current) return;
      setOutcome({
        ok: false,
        name: trimmedName,
        output: cause instanceof Error ? cause.message : '',
      });
    } finally {
      if (alive.current) setBusy(false);
    }
  };

  return (
    <section className="tags-panel" aria-busy={busy}>
      <header className="tags-head">
        <Icon name="mark" size={14} />
        <h3 className="tags-head__title">{t('tags.title')}</h3>
        <span className="tags-head__count">{tags.length}</span>
        <button
          type="button"
          className="btn btn--sm tags-head__new"
          onClick={openForm}
          disabled={!canCreate || busy || composing}
        >
          <Icon name="plus" size={12} />
          {t('tags.new')}
        </button>
      </header>

      {composing ? (
        <form className="tags-form" onSubmit={submit} aria-busy={busy}>
          <input
            className={invalidName ? 'tags-form__input tags-form__input--invalid' : 'tags-form__input'}
            value={name}
            placeholder={t('tags.namePlaceholder')}
            aria-label={t('tags.namePlaceholder')}
            aria-invalid={invalidName}
            aria-describedby={invalidName ? 'tags-form-hint' : undefined}
            autoComplete="off"
            spellCheck={false}
            disabled={busy}
            onChange={(event) => setName(event.target.value)}
          />
          {invalidName ? (
            <p className="tags-form__hint" id="tags-form-hint">
              A-Z a-z 0-9 . _ / -
            </p>
          ) : null}
          <input
            className="tags-form__input tags-form__input--message"
            value={message}
            placeholder={t('tags.messagePlaceholder')}
            aria-label={t('tags.messagePlaceholder')}
            autoComplete="off"
            disabled={busy}
            onChange={(event) => setMessage(event.target.value)}
          />
          <div className="tags-form__actions">
            <button type="button" className="btn btn--sm" onClick={cancelForm} disabled={busy}>
              {t('tags.cancel')}
            </button>
            <button type="submit" className="btn btn--primary btn--sm" disabled={!canSubmit}>
              {busy ? '…' : t('tags.create')}
            </button>
          </div>
        </form>
      ) : null}

      {outcome ? (
        <div className={outcome.ok ? 'notice tags-form__outcome' : 'error-box tags-form__outcome'} role={outcome.ok ? 'status' : 'alert'}>
          <Icon name={outcome.ok ? 'check' : 'shield'} size={16} />
          <span>
            {outcome.ok ? t('tags.created', { name: outcome.name }) : t('tags.createFailed')}
            {!outcome.ok && outcome.output ? (
              <span className="tags-form__output mono">{clipOutput(outcome.output)}</span>
            ) : null}
          </span>
        </div>
      ) : null}

      {state.loading ? (
        <div className="empty">{t('panel.loading')}</div>
      ) : state.error ? (
        <div className="empty">{t('panel.error')}</div>
      ) : tags.length === 0 ? (
        <div className="empty">{t('tags.empty')}</div>
      ) : (
        <table className="tags-table">
          <thead>
            <tr>
              <th>{t('tags.name')}</th>
              <th>{t('tags.commit')}</th>
              <th>{t('tags.date')}</th>
            </tr>
          </thead>
          <tbody>
            {tags.map((tag) => (
              <tr key={tag.name}>
                <td>
                  <span className="tags-name">{tag.name}</span>
                  {tag.subject ? <span className="tags-subject">{tag.subject}</span> : null}
                </td>
                <td>
                  <span className="tags-commit">{tag.shortSha}</span>
                </td>
                <td>
                  <span className="tags-date" title={formatDate(tag.date)}>
                    {formatDate(tag.date)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
