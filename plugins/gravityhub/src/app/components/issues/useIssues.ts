import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { t } from '../../../i18n';
import { useClient } from '../../lib/ports';
import type { Issue } from '../../lib/types';

export type IssueFilter = 'all' | 'open' | 'closed';

export interface PanelError {
  kind: 'load' | 'action';
  message: string;
}

const messageOf = (cause: unknown): string =>
  cause instanceof Error && cause.message ? cause.message : t('common.unknownError');

export function parseLabels(value: string): string[] {
  const seen = new Set<string>();
  const labels: string[] = [];
  for (const raw of value.split(',')) {
    const label = raw.trim();
    if (!label || seen.has(label)) continue;
    seen.add(label);
    labels.push(label);
  }
  return labels;
}

export function useIssues(repoId: string, author: string) {
  const client = useClient();
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<PanelError | null>(null);
  const [filter, setFilter] = useState<IssueFilter>('all');
  const [labelFilter, setLabelFilter] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const load = useCallback(
    async (showSkeleton: boolean): Promise<void> => {
      if (showSkeleton) setLoading(true);
      try {
        const next = await client.issues(repoId);
        if (!alive.current) return;
        setIssues(next);
        setError(null);
      } catch (cause) {
        if (!alive.current) return;
        setError({ kind: 'load', message: messageOf(cause) });
      } finally {
        if (alive.current) setLoading(false);
      }
    },
    [client, repoId],
  );

  useEffect(() => {
    void load(true);
  }, [load]);

  const mutate = useCallback(
    async (task: () => Promise<unknown>): Promise<boolean> => {
      setBusy(true);
      setError(null);
      try {
        await task();
      } catch (cause) {
        if (!alive.current) return false;
        setError({ kind: 'action', message: messageOf(cause) });
        setBusy(false);
        return false;
      }
      if (!alive.current) return false;
      setBusy(false);
      await load(false);
      return alive.current;
    },
    [load],
  );

  const openCount = useMemo(() => issues.filter((issue) => issue.state === 'open').length, [issues]);
  const closedCount = issues.length - openCount;

  const labelOptions = useMemo(() => {
    const seen = new Set<string>();
    for (const issue of issues) {
      for (const raw of issue.labels) {
        const label = raw.trim();
        if (label) seen.add(label);
      }
    }
    return [...seen].sort((a, b) => a.localeCompare(b));
  }, [issues]);

  useEffect(() => {
    if (labelFilter !== null && !labelOptions.includes(labelFilter)) setLabelFilter(null);
  }, [labelOptions, labelFilter]);

  const visible = useMemo(
    () =>
      issues.filter((issue) => {
        if (filter !== 'all' && issue.state !== filter) return false;
        if (labelFilter === null) return true;
        return issue.labels.some((label) => label.trim() === labelFilter);
      }),
    [issues, filter, labelFilter],
  );

  const createIssue = useCallback(
    async (input: { title: string; body: string; labelText: string }): Promise<boolean> => {
      const trimmed = input.title.trim();
      if (!trimmed || busy) return false;
      return mutate(() =>
        client.createIssue(repoId, {
          title: trimmed,
          body: input.body.trim() || undefined,
          labels: parseLabels(input.labelText),
          author,
        }),
      );
    },
    [author, busy, client, mutate, repoId],
  );

  const toggleState = useCallback(
    async (issue: Issue): Promise<void> => {
      if (busy) return;
      const next = issue.state === 'open' ? 'closed' : 'open';
      await mutate(async () => {
        const updated = await client.setIssueState(repoId, issue.number, next);
        if (!updated) throw new Error(t('common.unknownError'));
      });
    },
    [busy, client, mutate, repoId],
  );

  const addComment = useCallback(
    async (issueNumber: number, body: string): Promise<boolean> => {
      const text = body.trim();
      if (!text || busy) return false;
      return mutate(async () => {
        const updated = await client.addIssueComment(repoId, issueNumber, text, author);
        if (!updated) throw new Error(t('common.unknownError'));
      });
    },
    [author, busy, client, mutate, repoId],
  );

  return {
    issues,
    loading,
    error,
    busy,
    filter,
    setFilter,
    labelFilter,
    setLabelFilter,
    openCount,
    closedCount,
    labelOptions,
    visible,
    createIssue,
    toggleState,
    addComment,
  };
}
