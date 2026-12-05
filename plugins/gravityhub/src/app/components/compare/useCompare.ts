import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { t } from '../../../i18n';
import { useClient } from '../../lib/ports';
import type { CompareResult } from '../../lib/types';

export interface MergeOutcome {
  ok: boolean;
  detail?: string;
  conflicts?: string[];
}

export function useCompare(repoId: string, branch: string | null, branches: string[]) {
  const client = useClient();

  const options = useMemo<string[]>(() => {
    const unique: string[] = [];
    for (const value of branches) {
      if (value && !unique.includes(value)) unique.push(value);
    }
    if (unique.length === 0 && branch) unique.push(branch);
    return unique;
  }, [branches, branch]);

  const defaultBase = branch ?? options[0] ?? '';
  const defaultHead = options.find((value) => value !== defaultBase) ?? defaultBase;

  const [base, setBase] = useState<string>(defaultBase);
  const [head, setHead] = useState<string>(defaultHead);

  useEffect(() => {
    setBase(defaultBase);
    setHead(defaultHead);
  }, [defaultBase, defaultHead]);

  const [result, setResult] = useState<CompareResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [mergeConfirm, setMergeConfirm] = useState(false);
  const [merging, setMerging] = useState(false);
  const [mergeOutcome, setMergeOutcome] = useState<MergeOutcome | null>(null);

  const alive = useRef(true);
  const requestId = useRef(0);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      requestId.current += 1;
    };
  }, []);

  const run = useCallback(() => {
    if (!base || !head) return;

    requestId.current += 1;
    const id = requestId.current;

    setLoading(true);
    setError(null);
    setMergeOutcome(null);

    client
      .compare(repoId, base, head)
      .then((value) => {
        if (!alive.current || requestId.current !== id) return;
        setResult(value);
      })
      .catch((cause: unknown) => {
        if (!alive.current || requestId.current !== id) return;
        setResult(null);
        setError(cause instanceof Error ? cause.message : t('common.unknownError'));
      })
      .finally(() => {
        if (!alive.current || requestId.current !== id) return;
        setLoading(false);
      });
  }, [base, client, head, repoId]);

  /** Base↔head swap; any previous diff belongs to the old direction and is dropped. */
  const swap = useCallback((): void => {
    setBase(head);
    setHead(base);
    setResult(null);
    setError(null);
    setMergeOutcome(null);
  }, [base, head]);

  const changeBase = useCallback(
    (value: string): void => {
      setBase(value);
      if (head === value) setHead(options.find((item) => item !== value) ?? value);
    },
    [head, options],
  );

  const handleMerge = useCallback(
    async (targetHead: string): Promise<void> => {
      if (!mergeConfirm) {
        setMergeConfirm(true);
        setMergeOutcome(null);
        window.setTimeout(() => setMergeConfirm(false), 6000);
        return;
      }

      setMergeConfirm(false);
      setMerging(true);
      try {
        const outcome = await client.merge?.(repoId, targetHead);
        if (!outcome) return;
        setMergeOutcome(
          outcome.ok
            ? { ok: true, detail: outcome.output }
            : { ok: false, detail: outcome.output, conflicts: outcome.conflicts },
        );
      } catch (cause) {
        setMergeOutcome({
          ok: false,
          detail: cause instanceof Error ? cause.message : String(cause),
        });
      } finally {
        setMerging(false);
      }
    },
    [client, mergeConfirm, repoId],
  );

  return {
    canMerge: Boolean(client.merge),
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
  };
}
