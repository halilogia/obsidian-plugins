import { t } from '../../i18n';
import type { DiffFile } from '../lib/types';
import { DiffFileSection } from './diff/DiffFileSection';

export function DiffView({
  files,
  focusFile = null,
  focusLine = null,
  repoId = null,
  sha = null,
  branch = null,
}: {
  files: DiffFile[];
  focusFile?: string | null;
  focusLine?: number | null;
  repoId?: string | null;
  sha?: string | null;
  branch?: string | null;
}) {
  if (files.length === 0) {
    return <div className="empty">{t('diff.empty')}</div>;
  }

  return (
    <div>
      {files.map((file) => {
        const focused = focusFile !== null && file.path === focusFile;
        return (
          <DiffFileSection
            key={file.path}
            file={file}
            focused={focused}
            focusLine={focused ? focusLine : null}
            repoId={repoId}
            sha={sha}
            branch={branch}
          />
        );
      })}
    </div>
  );
}
