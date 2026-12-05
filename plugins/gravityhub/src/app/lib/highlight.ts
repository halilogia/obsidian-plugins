/**
 * Line-scoped syntax highlighting — no dependencies, no DOM.
 *
 * Every fragment is HTML-escaped before it is wrapped in a token span, so the
 * returned string is safe for dangerouslySetInnerHTML.
 * Highlighting is stateless per line: multi-line constructs (block comments,
 * template literals, fenced code) restart on every line.
 */

export type { HighlightToken } from './highlight/types';
export { escapeHtml } from './highlight/html';
export { highlightLine } from './highlight/render';
