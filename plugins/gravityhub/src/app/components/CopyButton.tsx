import { useState } from 'react';
import { Icon } from './Icon';
import { t } from '../../i18n';

interface Props {
  value: string;
  label?: string;
  className?: string;
}

export function CopyButton({ value, label = t('common.copy'), className }: Props) {
  const [copied, setCopied] = useState(false);

  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button
      type="button"
      className={`btn copy-btn ${className ?? ''}`}
      onClick={() => void copy()}
      data-copied={copied}
      title={value}
    >
      <Icon name={copied ? 'check' : 'copy'} size={14} />
      {copied ? t('common.copied') : label}
    </button>
  );
}
