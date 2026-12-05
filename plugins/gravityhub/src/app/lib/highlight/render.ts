import type { CompiledRules, HighlightToken, Language, Rule } from './types';
import { escapeHtml } from './html';
import { RULES, resolveLanguage } from './languages';

const cache = new Map<Language, CompiledRules>();

function compile(rules: Rule[]): CompiledRules {
  return {
    pattern: new RegExp(rules.map((rule) => `(${rule.source})`).join('|'), 'g'),
    kinds: rules.map((rule) => rule.kind),
  };
}

function render(code: string, rules: CompiledRules): string {
  const { pattern, kinds } = rules;
  pattern.lastIndex = 0;

  let out = '';
  let cursor = 0;
  let match = pattern.exec(code);

  while (match !== null) {
    const value = match[0];

    if (value.length === 0) {
      pattern.lastIndex += 1;
      match = pattern.exec(code);
      continue;
    }

    let kind: HighlightToken | null = null;
    for (let group = 1; group < match.length; group += 1) {
      if (match[group] !== undefined) {
        kind = kinds[group - 1] ?? null;
        break;
      }
    }

    if (match.index > cursor) out += escapeHtml(code.slice(cursor, match.index));
    const escaped = escapeHtml(value);
    out += kind ? `<span class="hl-${kind}">${escaped}</span>` : escaped;
    cursor = match.index + value.length;
    match = pattern.exec(code);
  }

  if (cursor < code.length) out += escapeHtml(code.slice(cursor));
  return out;
}

/** Highlights one line. Returns HTML-escaped markup; never throws. */
export function highlightLine(code: string, language: string | null): string {
  if (!code) return '';

  const lang = resolveLanguage(language);
  if (!lang) return escapeHtml(code);

  let rules = cache.get(lang);
  if (!rules) {
    rules = compile(RULES[lang]);
    cache.set(lang, rules);
  }

  return render(code, rules);
}
