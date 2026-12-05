import fs from 'node:fs/promises';
import path from 'node:path';
import { MAX_FILE_BYTES } from '../config.js';
import { isBinaryBuffer } from '../lib/fs-utils.js';
import { languageForFile } from '../lib/languages.js';
import { resolveBlobPath } from './tree.js';
import type { BlobPayload, RepoRef } from './types.js';

export async function readBlob(ref: RepoRef, relPath: string): Promise<BlobPayload> {
  const { abs, rel } = await resolveBlobPath(ref, relPath);
  const stat = await fs.stat(abs);
  const language = languageForFile(path.basename(abs))?.name ?? null;

  if (stat.size > MAX_FILE_BYTES) {
    return {
      path: rel,
      name: path.basename(abs),
      language,
      size: stat.size,
      text: null,
      binary: false,
      truncated: true,
    };
  }

  const buffer = await fs.readFile(abs);
  const binary = isBinaryBuffer(buffer);

  return {
    path: rel,
    name: path.basename(abs),
    language,
    size: stat.size,
    text: binary ? null : buffer.toString('utf8'),
    binary,
    truncated: false,
  };
}

export async function readRaw(ref: RepoRef, relPath: string): Promise<{ abs: string; size: number }> {
  const { abs } = await resolveBlobPath(ref, relPath);
  const stat = await fs.stat(abs);
  return { abs, size: stat.size };
}
