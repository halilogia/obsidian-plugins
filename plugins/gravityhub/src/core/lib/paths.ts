import path from 'node:path';
import { badRequest } from '../errors.js';

export const toPosix = (value: string): string => value.split(path.sep).join('/');

/** Resolves `rel` inside `base`, rejecting any escape attempt (`..`, absolute paths). */
export function safeResolve(base: string, rel: string): string {
  const normalizedBase = path.resolve(base);
  const cleaned = rel.replace(/^[/\\]+/, '');
  const target = path.resolve(normalizedBase, cleaned);
  const inside = target === normalizedBase || target.startsWith(normalizedBase + path.sep);
  if (!inside) throw badRequest(`path escapes repository: ${rel}`);
  return target;
}

export function relativePosix(base: string, target: string): string {
  const rel = path.relative(base, target);
  return rel === '' ? '' : toPosix(rel);
}
