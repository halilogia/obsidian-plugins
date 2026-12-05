import { useEffect, useState } from 'react';
import { useClient } from '../../lib/ports';
import type { RepoSummary } from '../../lib/types';

const EMPTY_REPOS: RepoSummary[] = [];
const EMPTY_FILES: string[] = [];

export function usePaletteData(open: boolean, repoId: string | null, branch: string | null) {
  const client = useClient();
  const [repos, setRepos] = useState<RepoSummary[]>(EMPTY_REPOS);
  const [files, setFiles] = useState<string[]>(EMPTY_FILES);

  useEffect(() => {
    if (!open) return;

    let alive = true;

    client
      .listRepos()
      .then((response) => {
        if (alive) setRepos(response.repos);
      })
      .catch((cause: unknown) => {
        console.warn('[gravityhub] palette: listRepos failed', cause);
      });

    if (repoId) {
      client
        .files(repoId, branch)
        .then((paths) => {
          if (alive) setFiles(paths);
        })
        .catch((cause: unknown) => {
          console.warn('[gravityhub] palette: files failed', cause);
        });
    } else {
      setFiles(EMPTY_FILES);
    }

    return () => {
      alive = false;
    };
  }, [open, client, repoId, branch]);

  return { repos, files };
}
