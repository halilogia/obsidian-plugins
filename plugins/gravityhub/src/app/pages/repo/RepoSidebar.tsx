import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Icon } from '../../components/Icon';
import { LanguageBar } from '../../components/LanguageBar';
import { t } from '../../../i18n';
import { formatDate, formatNumber, timeAgo } from '../../lib/format';
import { blobPath, commitPath } from '../../lib/router';
import type { RepoClient } from '../../lib/ports';
import type { RepoDetail, TreeEntry } from '../../lib/types';

interface Props {
  detail: RepoDetail;
  branch: string | null;
  client: RepoClient;
  entries?: TreeEntry[];
  onDescriptionUpdated?: () => void;
}

interface ProjectMeta {
  kind: 'node' | 'godot';
  name?: string;
  version?: string;
  scripts?: string[];
  mainScene?: string;
}

function remoteToWebUrl(remote: string | null): string | null {
  if (!remote) return null;
  const trimmed = remote.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed.replace(/\.git$/i, '');
  const ssh = /^git@([^:]+):(.+?)(?:\.git)?$/i.exec(trimmed);
  if (ssh) return `https://${ssh[1]}/${ssh[2]}`;
  return null;
}

function parseProjectMeta(kind: 'node' | 'godot', text: string): ProjectMeta | null {
  if (kind === 'node') {
    try {
      const pkg = JSON.parse(text) as {
        name?: unknown;
        version?: unknown;
        scripts?: Record<string, unknown>;
      };
      const scripts = pkg.scripts && typeof pkg.scripts === 'object' ? Object.keys(pkg.scripts) : [];
      return {
        kind: 'node',
        name: typeof pkg.name === 'string' ? pkg.name : undefined,
        version: typeof pkg.version === 'string' ? pkg.version : undefined,
        scripts: scripts.slice(0, 6),
      };
    } catch {
      return null;
    }
  }

  const nameMatch = /^config\/name="([^"]+)"/m.exec(text);
  const sceneMatch = /^run\/main_scene="([^"]+)"/m.exec(text);
  return {
    kind: 'godot',
    name: nameMatch?.[1],
    mainScene: sceneMatch?.[1],
  };
}

export function RepoSidebar({ detail, branch, client, entries = [], onDescriptionUpdated }: Props) {
  const { summary, branches, readme } = detail;
  const [editingDesc, setEditingDesc] = useState(false);
  const [descDraft, setDescDraft] = useState(summary.description);
  const [savingDesc, setSavingDesc] = useState(false);
  const [projectMeta, setProjectMeta] = useState<ProjectMeta | null>(null);

  useEffect(() => {
    setEditingDesc(false);
    setDescDraft(summary.description);
  }, [summary.id, summary.description]);

  const manifestEntry = useMemo(() => {
    if (readme) return null;
    if (entries.some((entry) => entry.path === 'package.json')) return { kind: 'node' as const, path: 'package.json' };
    if (entries.some((entry) => entry.path === 'project.godot')) return { kind: 'godot' as const, path: 'project.godot' };
    return null;
  }, [entries, readme]);

  useEffect(() => {
    if (!manifestEntry) {
      setProjectMeta(null);
      return;
    }
    let cancelled = false;
    void client
      .blob(summary.id, manifestEntry.path, branch)
      .then((blob) => {
        if (cancelled || blob.binary || !blob.text) return;
        setProjectMeta(parseProjectMeta(manifestEntry.kind, blob.text));
      })
      .catch(() => {
        if (!cancelled) setProjectMeta(null);
      });
    return () => {
      cancelled = true;
    };
  }, [client, summary.id, branch, manifestEntry]);

  const saveDescription = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    if (!client.setDescription || savingDesc) return;
    setSavingDesc(true);
    try {
      await client.setDescription(summary.id, descDraft);
      setEditingDesc(false);
      onDescriptionUpdated?.();
    } finally {
      setSavingDesc(false);
    }
  };

  const remoteUrl = remoteToWebUrl(summary.remote);

  return (
    <aside className="sidebar">
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <h3 style={{ marginBottom: 0 }}>{t('repo.about')}</h3>
          {client.setDescription && !editingDesc ? (
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => {
                setDescDraft(summary.description);
                setEditingDesc(true);
              }}
              title={t('repo.editDesc')}
            >
              {t('repo.edit')}
            </button>
          ) : null}
        </div>

        {editingDesc ? (
          <form onSubmit={(event) => void saveDescription(event)} style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <input
              type="text"
              className="create-repo-input"
              value={descDraft}
              maxLength={200}
              placeholder={t('repo.descriptionPlaceholder')}
              onChange={(event) => setDescDraft(event.target.value)}
              disabled={savingDesc}
              autoFocus
            />
            <div style={{ display: 'flex', gap: 6 }}>
              <button type="submit" className="btn btn--primary btn--sm" disabled={savingDesc}>
                {t('common.save')}
              </button>
              <button
                type="button"
                className="btn btn--sm"
                onClick={() => setEditingDesc(false)}
                disabled={savingDesc}
              >
                {t('repo.createCancel')}
              </button>
            </div>
          </form>
        ) : (
          <p className="muted" style={{ fontSize: 13, marginTop: 6 }}>
            {summary.description || t('common.noDescription')}
          </p>
        )}

        <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="root-path-row">
            <div className="root-path" style={{ flex: 1 }}>
              {summary.path}
            </div>
            {client.openFolder ? (
              <button
                type="button"
                className="btn btn--sm"
                onClick={() => void client.openFolder?.(summary.id)}
                title={t('repo.openFolder')}
                aria-label={t('repo.openFolder')}
              >
                <Icon name="folder" size={14} />
              </button>
            ) : null}
          </div>

          <div className="stats-grid">
            <div>
              <strong>{formatNumber(summary.commitCount)}</strong>
              {t('repo.stat.commits')}
            </div>
            <div>
              <strong>{formatNumber(summary.fileCount)}</strong>
              {t('repo.stat.files')}
            </div>
            <div>
              <strong>{branches.length}</strong>
              {t('repo.stat.branches')}
            </div>
            <div>
              <strong>{summary.isGit ? formatNumber(summary.changedFiles) : '—'}</strong>
              {t('repo.stat.changes')}
            </div>
            <div>
              <strong>{formatNumber(summary.pushCount)}</strong>
              {t('repo.stat.pushes')}
            </div>
            <div>
              <strong>{formatNumber(summary.ahead)}</strong>
              {t('repo.stat.ahead')}
            </div>
          </div>
        </div>
        {summary.upstream ? (
          <p className="muted" style={{ fontSize: 12, marginTop: 12, overflowWrap: 'anywhere' }}>
            {t('repo.upstream', { value: summary.upstream })}
            {summary.behind > 0 ? ` · ${t('repo.behind', { count: summary.behind })}` : ''}
          </p>
        ) : null}
        {summary.lastPush ? (
          <p className="muted" style={{ fontSize: 12 }}>
            {t('repo.lastPush', { time: timeAgo(summary.lastPush) })}
          </p>
        ) : null}
        {summary.remote ? (
          <p className="muted" style={{ fontSize: 12, marginTop: 12, overflowWrap: 'anywhere' }}>
            {remoteUrl ? (
              <a href={remoteUrl} target="_blank" rel="noreferrer">
                {t('repo.origin', { value: summary.remote })}
              </a>
            ) : (
              t('repo.origin', { value: summary.remote })
            )}
          </p>
        ) : null}
      </div>

      {projectMeta ? (
        <div className="card">
          <h3>{t('repo.projectSummary')}</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12 }}>
            {projectMeta.name ? (
              <div>
                <span className="muted">{t('repo.projectName')}: </span>
                <span className="mono">{projectMeta.name}</span>
                {projectMeta.version ? <span className="muted"> v{projectMeta.version}</span> : null}
              </div>
            ) : null}
            {projectMeta.mainScene ? (
              <div style={{ overflowWrap: 'anywhere' }}>
                <span className="muted">{t('repo.mainScene')}: </span>
                <span className="mono">{projectMeta.mainScene}</span>
              </div>
            ) : null}
            {projectMeta.scripts && projectMeta.scripts.length > 0 ? (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 2 }}>
                {projectMeta.scripts.map((script) => (
                  <span key={script} className="pill pill--muted mono">
                    {script}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="card">
        <h3>{t('repo.languages')}</h3>
        <LanguageBar languages={summary.languages} />
      </div>

      <div className="card">
        <h3>{t('repo.lastCommit')}</h3>
        {summary.lastCommit ? (
          <>
            <a
              href={`#${commitPath(summary.id, summary.lastCommit.sha, branch)}`}
              style={{ fontSize: 13, fontWeight: 600, display: 'block', overflowWrap: 'anywhere' }}
            >
              {summary.lastCommit.subject}
            </a>
            <p className="muted" style={{ fontSize: 12, marginTop: 6 }}>
              {summary.lastCommit.author} · {timeAgo(summary.lastCommit.date)}
            </p>
            <p className="muted" style={{ fontSize: 12 }}>
              {formatDate(summary.lastCommit.date)}
            </p>
          </>
        ) : (
          <p className="muted" style={{ fontSize: 13 }}>
            {t('repo.empty.history')}
          </p>
        )}
      </div>

      {readme ? (
        <div className="card">
          <h3>{t('repo.shortcuts')}</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <a className="btn btn--sm" href={`#${blobPath(summary.id, readme.name, branch)}`}>
              <Icon name="file" size={14} />
              {t('repo.readmeSource')}
            </a>
            {client.rawUrl(summary.id, readme.name) ? (
              <a
                className="btn btn--sm"
                href={client.rawUrl(summary.id, readme.name)}
                target="_blank"
                rel="noreferrer"
              >
                <Icon name="copy" size={14} />
                {t('repo.readmeRaw')}
              </a>
            ) : null}
          </div>
        </div>
      ) : null}
    </aside>
  );
}
