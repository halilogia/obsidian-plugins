import { useState, type FormEvent } from 'react';
import { t } from '../../../i18n';

interface Props {
  busy: boolean;
  onCancel: () => void;
  onSubmit: (input: { title: string; body: string; labelText: string }) => Promise<boolean>;
}

export function IssueComposeForm({ busy, onCancel, onSubmit }: Props) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [labelText, setLabelText] = useState('');

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const created = await onSubmit({ title, body, labelText });
    if (!created) return;
    setTitle('');
    setBody('');
    setLabelText('');
  };

  return (
    <form className="issues-form" onSubmit={handleSubmit}>
      <input
        className="issues-input"
        value={title}
        placeholder={t('issues.titlePlaceholder')}
        aria-label={t('issues.titlePlaceholder')}
        onChange={(event) => setTitle(event.target.value)}
      />
      <textarea
        className="issues-textarea"
        rows={3}
        value={body}
        placeholder={t('issues.bodyPlaceholder')}
        aria-label={t('issues.bodyPlaceholder')}
        onChange={(event) => setBody(event.target.value)}
      />
      <input
        className="issues-input"
        value={labelText}
        placeholder={t('issues.labelsPlaceholder')}
        aria-label={t('issues.labelsPlaceholder')}
        onChange={(event) => setLabelText(event.target.value)}
      />
      <div className="issues-form__actions">
        <button type="button" className="btn btn--sm" onClick={onCancel}>
          {t('issues.cancel')}
        </button>
        <button type="submit" className="btn btn--primary btn--sm" disabled={!title.trim() || busy}>
          {t('issues.submit')}
        </button>
      </div>
    </form>
  );
}
