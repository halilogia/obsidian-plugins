import { useEffect, useMemo, useRef } from 'react';
import DOMPurify from 'dompurify';
import { marked } from 'marked';
import { useClient } from '../lib/ports';

marked.setOptions({ gfm: true, breaks: false });

interface Props {
  markdown: string;
  repoId?: string;
  baseDir?: string;
}

/**
 * Resolves relative README links inside the app and tags relative images so the host can
 * stream them (Obsidian has no raw file URL, so images are fetched as data URLs).
 */
function rewriteRelativeUrls(html: string, repoId: string, baseDir: string): string {
  const template = document.createElement('template');
  template.innerHTML = html;

  const join = (href: string): string => {
    const clean = href.replace(/^\.\//, '');
    if (baseDir && !clean.startsWith(baseDir)) return `${baseDir}/${clean}`;
    return clean;
  };

  template.content.querySelectorAll('img[src]').forEach((img) => {
    const src = img.getAttribute('src') ?? '';
    if (/^(https?:|data:)/i.test(src)) return;
    const target = join(src.replace(/^\/+/, ''));
    img.setAttribute('data-repo-asset', target);
    img.removeAttribute('src');
  });

  template.content.querySelectorAll('a[href]').forEach((anchor) => {
    const href = anchor.getAttribute('href') ?? '';
    if (/^(https?:|mailto:|#)/i.test(href)) {
      if (/^https?:/i.test(href)) {
        anchor.setAttribute('target', '_blank');
        anchor.setAttribute('rel', 'noreferrer noopener');
      }
      return;
    }
    const target = join(href.replace(/^\/+/, ''));
    anchor.setAttribute('href', `#/repo/${encodeURIComponent(repoId)}/blob/${encodeURIComponent(target)}`);
  });

  return template.innerHTML;
}

export function Markdown({ markdown, repoId = '', baseDir = '' }: Props) {
  const client = useClient();
  const container = useRef<HTMLDivElement>(null);

  const html = useMemo(() => {
    const raw = marked.parse(markdown, { async: false }) as string;
    const withUrls = repoId ? rewriteRelativeUrls(raw, repoId, baseDir) : raw;
    return DOMPurify.sanitize(withUrls, {
      ADD_ATTR: ['target', 'rel', 'data-repo-asset'],
      FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'style'],
    });
  }, [markdown, repoId, baseDir]);

  useEffect(() => {
    const host = container.current;
    if (!host || !repoId || !client.readAsset) return;

    const images = [...host.querySelectorAll<HTMLImageElement>('img[data-repo-asset]')];
    let cancelled = false;

    for (const image of images) {
      const target = image.dataset.repoAsset;
      if (!target) continue;
      client
        .readAsset(repoId, target)
        .then((url) => {
          if (cancelled) return;
          if (url) image.src = url;
          else image.classList.add('markdown-image--missing');
        })
        .catch(() => {
          if (!cancelled) image.classList.add('markdown-image--missing');
        });
    }

    return () => {
      cancelled = true;
    };
  }, [html, repoId, client]);

  return <div className="markdown" ref={container} dangerouslySetInnerHTML={{ __html: html }} />;
}
