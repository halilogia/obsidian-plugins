import esbuild from 'esbuild';
import fs from 'node:fs/promises';
import path from 'node:path';
import postcss from 'postcss';

const here = import.meta.dirname;
const production = process.argv.includes('production');
const stylesDir = path.join(here, 'src', 'styles');
const SCOPED_ROOT = '.gravityhub-root';

function scopeSelector(selector) {
  return selector
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      if (part.startsWith(':root')) return part.replace(':root', SCOPED_ROOT);
      if (part.startsWith("[data-theme='dark']")) {
        return part.replace("[data-theme='dark']", `[data-theme='dark'] ${SCOPED_ROOT}`);
      }
      return `${SCOPED_ROOT} ${part}`;
    })
    .join(', ');
}

async function scopedCss(file) {
  const source = await fs.readFile(file, 'utf8');
  const root = postcss.parse(source, { from: file });

  root.walkRules((rule) => {
    const parent = rule.parent;
    if (parent && parent.type === 'atrule' && /keyframes$/.test(parent.name)) return;
    rule.selector = scopeSelector(rule.selector);
  });

  return root.toString();
}

async function buildStyles() {
  const parts = [];
  for (const file of ['tokens.css', 'obsidian-base.css', 'base.css', 'components.css', 'pages.css', 'highlight.css', 'palette.css', 'file-column.css', 'issues.css', 'compare.css', 'graph.css', 'blame.css', 'search.css', 'global-search.css', 'create-repo.css']) {
    const full = path.join(stylesDir, file);
    parts.push(file === 'obsidian-base.css' ? await fs.readFile(full, 'utf8') : await scopedCss(full));
  }

  await fs.writeFile(path.join(here, 'styles.css'), parts.join('\n\n'), 'utf8');
}

const context = await esbuild.context({
  entryPoints: [path.join(here, 'src', 'main.ts')],
  bundle: true,
  outfile: path.join(here, 'main.js'),
  format: 'cjs',
  platform: 'node',
  target: 'es2022',
  external: ['obsidian', 'electron'],
  sourcemap: false,
  minify: production,
  logLevel: 'info',
  define: { 'process.env.NODE_ENV': production ? '"production"' : '"development"' },
});

if (production) {
  await context.rebuild();
  await context.dispose();
  await buildStyles();
  console.log('[gravityhub] build tamam');
} else {
  await context.watch();
  await buildStyles();
  console.log('[gravityhub] watch modunda — Obsidian\'da Ctrl+R ile yenile');
}
