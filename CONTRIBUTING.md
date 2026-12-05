# Contributing / Katkıda Bulunma

Thank you for your interest in contributing to `obsidian-plugins`!

## Repository Structure

```text
obsidian-plugins/
├── plugins/
│   ├── ai-cockpit/          # TypeScript + esbuild
│   ├── devlog-viewer/       # TypeScript + esbuild
│   ├── gravityhub/          # TypeScript + esbuild
│   ├── obsidian-ai/         # TypeScript + esbuild
│   ├── session-inspector/   # Standalone JS + CSS
│   └── three-space-graph/   # TypeScript + Three.js + esbuild
├── scripts/run-all.mjs      # Monorepo build & typecheck helper
└── .github/workflows/ci.yml # CI validation for all plugins
```

## Development Setup

1. Fork and clone the repository:
   ```bash
   git clone https://github.com/halilogia/obsidian-plugins.git
   cd obsidian-plugins
   ```
2. Install dependencies for all TypeScript plugins (or a single plugin):
   ```bash
   npm run install:all
   # or for one plugin:
   cd plugins/three-space-graph && npm ci
   ```
3. Run typecheck and production build:
   ```bash
   npm run typecheck:all
   npm run build:all
   ```

## Pull Request Checklist

- [ ] Changes are scoped to the relevant plugin(s) under `plugins/<name>/`.
- [ ] `npx tsc --noEmit` and `npm run build` pass with zero errors.
- [ ] No personal vault paths, API keys, `data.json`, or `node_modules/` are committed.
- [ ] `README.md` / `CHANGELOG.md` updated if user-facing behavior changed.
