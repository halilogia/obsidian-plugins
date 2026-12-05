export interface LanguageInfo {
  name: string;
  color: string;
}

const LANGUAGES: Record<string, LanguageInfo> = {
  ts: { name: 'TypeScript', color: '#3178c6' },
  tsx: { name: 'TypeScript', color: '#3178c6' },
  mts: { name: 'TypeScript', color: '#3178c6' },
  cts: { name: 'TypeScript', color: '#3178c6' },
  js: { name: 'JavaScript', color: '#f1e05a' },
  jsx: { name: 'JavaScript', color: '#f1e05a' },
  mjs: { name: 'JavaScript', color: '#f1e05a' },
  cjs: { name: 'JavaScript', color: '#f1e05a' },
  gd: { name: 'GDScript', color: '#355570' },
  py: { name: 'Python', color: '#3572A5' },
  rs: { name: 'Rust', color: '#dea584' },
  go: { name: 'Go', color: '#00ADD8' },
  cs: { name: 'C#', color: '#178600' },
  c: { name: 'C', color: '#555555' },
  h: { name: 'C', color: '#555555' },
  cpp: { name: 'C++', color: '#f34b7d' },
  hpp: { name: 'C++', color: '#f34b7d' },
  java: { name: 'Java', color: '#b07219' },
  kt: { name: 'Kotlin', color: '#A97BFF' },
  swift: { name: 'Swift', color: '#F05138' },
  dart: { name: 'Dart', color: '#00B4AB' },
  lua: { name: 'Lua', color: '#000080' },
  rb: { name: 'Ruby', color: '#701516' },
  php: { name: 'PHP', color: '#4F5D95' },
  vue: { name: 'Vue', color: '#41b883' },
  svelte: { name: 'Svelte', color: '#ff3e00' },
  shader: { name: 'Shader', color: '#222c37' },
  glsl: { name: 'GLSL', color: '#5686a5' },
  hlsl: { name: 'HLSL', color: '#aace60' },
  html: { name: 'HTML', color: '#e34c26' },
  htm: { name: 'HTML', color: '#e34c26' },
  css: { name: 'CSS', color: '#563d7c' },
  scss: { name: 'SCSS', color: '#c6538c' },
  sql: { name: 'SQL', color: '#e38c00' },
  json: { name: 'JSON', color: '#8b949e' },
  yml: { name: 'YAML', color: '#cb171e' },
  yaml: { name: 'YAML', color: '#cb171e' },
  toml: { name: 'TOML', color: '#9c4221' },
  md: { name: 'Markdown', color: '#083fa1' },
  ps1: { name: 'PowerShell', color: '#012456' },
  bat: { name: 'Batch', color: '#C1F12E' },
};

export function languageForFile(fileName: string): LanguageInfo | null {
  const dot = fileName.lastIndexOf('.');
  if (dot < 0) return null;
  const ext = fileName.slice(dot + 1).toLowerCase();
  return LANGUAGES[ext] ?? null;
}

export interface LanguageStat {
  name: string;
  color: string;
  files: number;
  percent: number;
}

export function summarizeLanguages(files: string[]): LanguageStat[] {
  const counts = new Map<string, { files: number; color: string }>();

  for (const file of files) {
    const info = languageForFile(file);
    if (!info) continue;
    const current = counts.get(info.name);
    if (current) current.files += 1;
    else counts.set(info.name, { files: 1, color: info.color });
  }

  const total = [...counts.values()].reduce((sum, item) => sum + item.files, 0);
  if (total === 0) return [];

  return [...counts.entries()]
    .map(([name, item]) => ({
      name,
      color: item.color,
      files: item.files,
      percent: Math.round((item.files / total) * 1000) / 10,
    }))
    .sort((a, b) => b.files - a.files)
    .slice(0, 8);
}
