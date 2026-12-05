import { useCallback, useState } from 'react';
import { t } from '../../../i18n';
import type { RepoClient } from '../../lib/ports';

export interface PushResult {
  ok: boolean;
  text: string;
  detail?: string;
}

export function useRepoPush(client: RepoClient, repoId: string, onSuccess: () => void) {
  const [pushing, setPushing] = useState(false);
  const [pushConfirm, setPushConfirm] = useState(false);
  const [pushResult, setPushResult] = useState<PushResult | null>(null);

  const resetPush = useCallback(() => {
    setPushConfirm(false);
    setPushResult(null);
  }, []);

  const handlePush = useCallback(async () => {
    if (!pushConfirm) {
      setPushConfirm(true);
      setPushResult(null);
      window.setTimeout(() => setPushConfirm(false), 6000);
      return;
    }

    setPushing(true);
    setPushConfirm(false);
    try {
      const result = await client.push?.(repoId);
      if (!result) return;
      if (result.ok) {
        setPushResult({ ok: true, text: t('repo.pushOk', { branch: result.branch }) });
        onSuccess();
      } else {
        setPushResult({ ok: false, text: t('repo.pushFailed'), detail: result.output });
      }
    } catch (error) {
      setPushResult({
        ok: false,
        text: t('repo.pushFailed'),
        detail: error instanceof Error ? error.message : String(error),
      });
    } finally {
      setPushing(false);
    }
  }, [client, onSuccess, pushConfirm, repoId]);

  return { pushing, pushConfirm, pushResult, resetPush, handlePush };
}
