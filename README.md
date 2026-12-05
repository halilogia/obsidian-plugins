# Obsidian Plugins Collection (`halilogia/obsidian-plugins`)

<p align="center">
  <a href="#english">English</a> • <a href="#türkçe">Türkçe</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="License: MIT" />
  <img src="https://img.shields.io/badge/Obsidian-1.4%2B-7c3aed.svg" alt="Obsidian 1.4+" />
  <img src="https://img.shields.io/badge/TypeScript-5.x-3178c6.svg" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Three.js-WebGL2-000000.svg" alt="Three.js" />
  <img src="https://github.com/halilogia/obsidian-plugins/actions/workflows/ci.yml/badge.svg" alt="CI" />
</p>

---

<a id="english"></a>

## English

A curated monorepo of **6 custom, local-first Obsidian plugins** built for AI-assisted engineering workflows, local LLM writing, Git repository exploration, engineering devlogs, and cinematic 3D vault visualization.

### Plugins Overview

| Plugin | ID | Version | Description | Platform | Docs |
| :--- | :--- | :---: | :--- | :---: | :--- |
| **3D Uzay Grafiği (Three.js)** | `three-space-graph` | `1.0.0` | Interactive 3D constellation graph & Interstellar Gargantua black hole (Schwarzschild raymarching + ACES HDR Bloom) | All | [README](plugins/three-space-graph/README.md) |
| **AI Kokpit** | `ai-cockpit` | `1.0.0` | Activity/token heatmap, AI session timeline, quota strip, commit chart & secret-redacted memory generator | Desktop | [README](plugins/ai-cockpit/README.md) |
| **Obsidian AI** | `obsidian-ai` | `1.0.0` | Native inline AI writing & thinking assistant powered by local LLMs (`localhost` / Ollama / LM Studio) | Desktop | [README](plugins/obsidian-ai/README.md) |
| **Repolar (GravityHub)** | `gravityhub` | `0.1.0` | GitHub-style local repository browser inside Obsidian: file tree, README preview, commit history & word diffs | Desktop | [README](plugins/gravityhub/README.md) |
| **DevLog** | `devlog-viewer` | `1.0.0` | Interactive engineering devlog timeline with tag filters, metro rail view & instant note links | Desktop | [README](plugins/devlog-viewer/README.md) |
| **Oturum Müfettişi** | `session-inspector` | `1.0.0` | Collapsible right-sidebar inspector for `.md` agent sessions (subagents, artifacts & goals) | All | [README](plugins/session-inspector/README.md) |

### Highlights

- **Interstellar Gargantua 3D Space Graph (`three-space-graph`)**: Custom GLSL Schwarzschild null-geodesic raymarcher with RK2 integration, flared volumetric turbulent accretion disk, relativistic Doppler beaming, razor-thin photon ring, and `EffectComposer` + `UnrealBloomPass` + `ACESFilmicToneMapping`.
- **Local-First & Privacy-Preserving**: Zero telemetry, no external tracking, and automatic secret redaction (`redactSecrets`) before any optional LLM digest call.
- **Full Bilingual Support**: Documentation and key UIs support both English and Turkish.

### Quick Start & Build

#### Build all TypeScript plugins at once
```bash
git clone https://github.com/halilogia/obsidian-plugins.git
cd obsidian-plugins
npm run install:all
npm run build:all
```

#### Build a single plugin
```bash
cd plugins/three-space-graph
npm ci
npx tsc --noEmit
npm run build
```

#### Install into your Obsidian Vault
Copy `manifest.json`, `main.js`, and `styles.css` from `plugins/<plugin-id>/` into:
```text
<your-vault>/.obsidian/plugins/<plugin-id>/
```
Then enable the plugin in **Obsidian → Settings → Community plugins**. *(For `session-inspector`, `main.js` is already pre-bundled and ready to copy directly.)*

### Security & Privacy

See [SECURITY.md](SECURITY.md) for our local-first guarantees and vulnerability disclosure policy.

---

<a id="türkçe"></a>

## Türkçe

Yapay zekâ destekli mühendislik akışları, yerel LLM yazım asistanı, Git depo tarayıcısı, mühendislik günlükleri ve sinematik 3B kasa görselleştirmesi için geliştirilmiş **6 adet yerel-öncelikli (local-first) Obsidian eklentisi** koleksiyonu.

### Eklenti Listesi

| Eklenti | ID | Sürüm | Açıklama | Platform | Doküman |
| :--- | :--- | :---: | :--- | :---: | :--- |
| **3D Uzay Grafiği (Three.js)** | `three-space-graph` | `1.0.0` | 3B takımyıldızı grafiği ve Interstellar Gargantua karadeliği (Schwarzschild ışın bükülmesi + ACES HDR Bloom) | Tümü | [README](plugins/three-space-graph/README.md) |
| **AI Kokpit** | `ai-cockpit` | `1.0.0` | Aktivite/token ısı haritası, AI oturum zaman şeridi, kota monitörü, commit grafiği ve secret temizlemeli hafıza üreticisi | Masaüstü | [README](plugins/ai-cockpit/README.md) |
| **Obsidian AI** | `obsidian-ai` | `1.0.0` | Yerel LLM'ler (`localhost` / Ollama / LM Studio) ile çalışan satır içi yapay zekâ yazım ve düşünme asistanı | Masaüstü | [README](plugins/obsidian-ai/README.md) |
| **Repolar (GravityHub)** | `gravityhub` | `0.1.0` | Obsidian içinde GitHub tarzı yerel depo tarayıcısı: dosya ağacı, README önizleme, commit geçmişi ve diff | Masaüstü | [README](plugins/gravityhub/README.md) |
| **DevLog** | `devlog-viewer` | `1.0.0` | Etiket filtreleri, metro rayı görünümü ve anında not bağlantıları sunan etkileşimli mühendislik günlüğü zaman şeridi | Masaüstü | [README](plugins/devlog-viewer/README.md) |
| **Oturum Müfettişi** | `session-inspector` | `1.0.0` | Açık `.md` ajan oturumları için sağ kenar çubuğunda alt ajanlar, artifact'lar ve hedefler paneli | Tümü | [README](plugins/session-inspector/README.md) |

### Hızlı Kurulum ve Derleme

```bash
git clone https://github.com/halilogia/obsidian-plugins.git
cd obsidian-plugins
npm run install:all
npm run build:all
```

Derlenen her eklentinin `manifest.json`, `main.js` ve `styles.css` dosyalarını kasanızdaki `<kasa>/.obsidian/plugins/<eklenti-id>/` klasörüne kopyalayıp **Ayarlar → Topluluk Eklentileri** altından etkinleştirin.

## License / Lisans

[MIT](LICENSE) © 2026 Halil Emre ([halilogia](https://github.com/halilogia))
