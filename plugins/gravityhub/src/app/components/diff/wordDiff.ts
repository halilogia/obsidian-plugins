import { escapeHtml } from '../../lib/highlight';
import type { Row } from './patch';

/** Lines longer than this skip word marks; 4000 chars keeps LCS cheap. */
const MAX_MARKED_LINE = 4000;
/** Token budget per side: bails out of the quadratic table on huge lines. */
const MAX_MARKED_TOKENS = 400;

const WORD_TOKEN = /[A-Za-z0-9_$]+|\s+|[^\sA-Za-z0-9_$]/g;

function tokenizeLine(line: string): string[] {
  return line.match(WORD_TOKEN) ?? [];
}

/**
 * Marks the parts of a removed/added pair that LCS does not share.
 * Returns escaped HTML for [before, after], or null when the pair is skipped.
 */
function markWords(before: string, after: string): [string, string] | null {
  if (before === after) return null;
  if (before.length > MAX_MARKED_LINE || after.length > MAX_MARKED_LINE) return null;

  const a = tokenizeLine(before);
  const b = tokenizeLine(after);
  if (a.length === 0 || b.length === 0) return null;
  if (a.length > MAX_MARKED_TOKENS || b.length > MAX_MARKED_TOKENS) return null;

  const width = b.length + 1;
  const lcs = new Uint32Array((a.length + 1) * width);

  for (let x = a.length - 1; x >= 0; x -= 1) {
    for (let y = b.length - 1; y >= 0; y -= 1) {
      lcs[x * width + y] =
        a[x] === b[y]
          ? lcs[(x + 1) * width + y + 1] + 1
          : Math.max(lcs[(x + 1) * width + y], lcs[x * width + y + 1]);
    }
  }

  let x = 0;
  let y = 0;
  let beforeHtml = '';
  let afterHtml = '';
  let removed = '';
  let added = '';

  const flush = (): void => {
    if (removed) {
      beforeHtml += `<span class="diff-word">${escapeHtml(removed)}</span>`;
      removed = '';
    }
    if (added) {
      afterHtml += `<span class="diff-word">${escapeHtml(added)}</span>`;
      added = '';
    }
  };

  while (x < a.length && y < b.length) {
    if (a[x] === b[y]) {
      flush();
      beforeHtml += escapeHtml(a[x]);
      afterHtml += escapeHtml(b[y]);
      x += 1;
      y += 1;
      continue;
    }

    if (lcs[(x + 1) * width + y] >= lcs[x * width + y + 1]) {
      removed += a[x];
      x += 1;
    } else {
      added += b[y];
      y += 1;
    }
  }

  while (x < a.length) {
    removed += a[x];
    x += 1;
  }
  while (y < b.length) {
    added += b[y];
    y += 1;
  }
  flush();

  return [beforeHtml, afterHtml];
}

/**
 * Pairs a deleted run with the added run that follows it position by position.
 * Maps row index -> escaped HTML for that row.
 */
export function buildWordMarks(rows: Row[]): Map<number, string> {
  const marks = new Map<number, string>();

  let index = 0;
  while (index < rows.length) {
    if (rows[index].type !== 'del') {
      index += 1;
      continue;
    }

    const delStart = index;
    while (index < rows.length && rows[index].type === 'del') index += 1;
    const delEnd = index;

    let addEnd = index;
    while (addEnd < rows.length && rows[addEnd].type === 'add') addEnd += 1;

    const pairs = Math.min(delEnd - delStart, addEnd - delEnd);
    for (let offset = 0; offset < pairs; offset += 1) {
      const delIndex = delStart + offset;
      const addIndex = delEnd + offset;
      const marked = markWords(rows[delIndex].text, rows[addIndex].text);
      if (!marked) continue;
      marks.set(delIndex, marked[0]);
      marks.set(addIndex, marked[1]);
    }

    index = Math.max(delEnd, addEnd);
  }

  return marks;
}
