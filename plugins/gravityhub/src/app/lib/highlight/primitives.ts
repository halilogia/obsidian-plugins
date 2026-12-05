import type { HighlightToken, Rule } from './types';

/* Double-, single- and backtick-quoted literals. Each body consumes at least
 * one character per repetition and the branches are mutually exclusive, so the
 * patterns stay linear on hostile input. */
export const DQ_STRING = '"(?:[^"\\\\]|\\\\.)*"?';
export const SQ_STRING = "'(?:[^'\\\\]|\\\\.)*'?";
export const BT_STRING = '`(?:[^`\\\\]|\\\\.)*`?';

export const STRING_ANY: Rule = { kind: 'string', source: `${DQ_STRING}|${SQ_STRING}|${BT_STRING}` };
export const STRING_PLAIN: Rule = { kind: 'string', source: `${DQ_STRING}|${SQ_STRING}` };
export const DQ_ONLY: Rule = { kind: 'string', source: DQ_STRING };

export const NUMBER: Rule = {
  kind: 'number',
  source:
    '\\b(?:0[xX][0-9a-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|\\d[\\d_]*(?:\\.\\d[\\d_]*)?(?:[eE][+-]?\\d+)?)\\b',
};

export const PUNCT: Rule = {
  kind: 'punct',
  source: '[{}()\\[\\];,.:?!<>=+\\-*/%&|^~]',
};

export const TYPE_CAPS: Rule = { kind: 'type', source: '\\b[A-Z][A-Za-z0-9_]*\\b' };

export const CALL: Rule = { kind: 'function', source: '\\b[A-Za-z_$][\\w$]*(?=\\s*\\()' };

export const SLASH_COMMENTS: Rule[] = [
  { kind: 'comment', source: '//[^\\n]*' },
  { kind: 'comment', source: '/\\*[\\s\\S]*?(?:\\*/|$)' },
];

export const HASH_COMMENT: Rule = { kind: 'comment', source: '#[^\\n]*' };

export function words(kind: HighlightToken, list: readonly string[]): Rule {
  return { kind, source: `\\b(?:${list.join('|')})\\b` };
}
