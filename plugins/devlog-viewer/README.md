# DevLog Viewer (`devlog-viewer`)

<p align="center">
  <a href="#english">English</a> • <a href="#türkçe">Türkçe</a>
</p>

<a id="english"></a>

## English

Presents engineering devlog markdown notes inside Obsidian as an interactive timeline with tag filters, a metro-rail view, and instant file links.

### Key Features
- **Interactive Timeline & Metro Rail**: Chronological devlog cards with visual metro-line connections.
- **Tag & Project Filtering**: Quickly filter entries by tag, project, or status.
- **Instant Note Links**: Jump straight to the underlying markdown note or referenced files.

### Build & Install
```bash
npm ci
npx tsc --noEmit
npm run build
```
Copy `manifest.json`, `main.js`, and `styles.css` to `<your-vault>/.obsidian/plugins/devlog-viewer/`.

---

<a id="türkçe"></a>

## Türkçe

Mühendislik günlüklerini (DevLog) Obsidian içinde etkileşimli zaman şeridi, etiket filtreleri, metro rayı görünümü ve anında dosya bağlantılarıyla sunar.
