import { useEffect, useRef } from 'react';
import { t } from '../../../i18n';
import type { DiffFile } from '../../lib/types';
import { Icon } from '../Icon';
import { DiffBody } from './DiffBody';

/** Stable anchor id for a path; `data-file` keeps the raw path for lookups. */
const fileAnchorId = (path: string): string => `diff-file-${path.replace(/[^A-Za-z0-9._-]+/g, '-')}`;

interface DiffFileSectionProps {
  file: DiffFile;
  focused: boolean;
  focusLine: number | null;
  repoId: string | null;
  sha: string | null;
  branch: string | null;
}

export function DiffFileSection({ file, focused, focusLine, repoId, sha, branch }: DiffFileSectionProps) {
  const section = useRef<HTMLElement | null>(null);
  const scrolled = useRef(false);

  // Bring the file into the page viewport once, so a deep link to a file far
  // down the commit does not land on the first diff.
  useEffect(() => {
    if (!focused || scrolled.current) return;
    scrolled.current = true;
    section.current?.scrollIntoView({ block: 'start' });
  }, [focused]);

  return (
    <section className="diff-file" ref={section} data-file={file.path}>
      <header className="diff-file__header" id={fileAnchorId(file.path)}>
        <Icon name="file" size={14} />
        <span style={{ overflowWrap: 'anywhere' }}>{file.path}</span>
        <span className="diff-file__stats">
          <span className="additions">+{file.additions}</span>
          <span className="deletions">−{file.deletions}</span>
        </span>
      </header>
      <DiffBody file={file} focusLine={focusLine} repoId={repoId} sha={sha} branch={branch} />
      {file.truncated ? (
        <div className="notice" style={{ margin: 12 }}>
          {t('diff.truncated')}
        </div>
      ) : null}
    </section>
  );
}
