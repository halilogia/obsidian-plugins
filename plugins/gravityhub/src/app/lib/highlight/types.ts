export type HighlightToken =
  | 'keyword'
  | 'string'
  | 'comment'
  | 'number'
  | 'function'
  | 'type'
  | 'attr'
  | 'tag'
  | 'punct';

export type Language =
  | 'ts'
  | 'tsx'
  | 'js'
  | 'jsx'
  | 'json'
  | 'gd'
  | 'py'
  | 'rs'
  | 'sh'
  | 'css'
  | 'scss'
  | 'html'
  | 'md'
  | 'yaml'
  | 'toml';

export interface Rule {
  kind: HighlightToken | null;
  source: string;
}

export interface CompiledRules {
  pattern: RegExp;
  kinds: (HighlightToken | null)[];
}
