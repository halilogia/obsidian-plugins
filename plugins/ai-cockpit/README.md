# AI Kokpit (`ai-cockpit`)

<p align="center">
  <a href="#english">English</a> • <a href="#türkçe">Türkçe</a>
</p>

<a id="english"></a>

## English

A fixed home-screen cockpit dashboard for Obsidian that tracks AI coding sessions, token/activity heatmaps, model quotas, Git commit charts, and structured project memory generation.

### Key Features
- **Activity & Token Heatmap**: Visualizes daily AI session volume and token consumption.
- **Session Timeline & Cards**: Browse, filter, star, and highlight AI session notes directly inside Obsidian.
- **Quota & Model Panels**: Monitor local model quotas and usage statistics.
- **Secret-Redacted Memory Generator**: Built-in `redactSecrets()` strips API keys (`sk-`, `AIza`, `Bearer ...`) before sending session digests to any configured LLM endpoint.

### Build & Install
```bash
npm ci
npx tsc --noEmit
npm run build
```
Copy `manifest.json`, `main.js`, and `styles.css` to `<your-vault>/.obsidian/plugins/ai-cockpit/`.

---

<a id="türkçe"></a>

## Türkçe

Obsidian ana ekranında sabit bir kokpit olarak çalışan; AI oturum zaman şeridini, token/aktivite ısı haritasını, model kotalarını, commit grafiklerini ve otomatik hafıza üretimini tek yerde sunan eklenti.

### Özellikler
- Günlük aktivite ve token tüketimi ısı haritası.
- Oturum kartları, yıldızlama, vurgulama ve hızlı not gezintisi.
- İsteğe bağlı LLM özetleme öncesinde API anahtarlarını (`sk-`, `AIza`, `Bearer`) otomatik maskeleyen `redactSecrets()` koruması.
