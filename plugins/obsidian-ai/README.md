# Obsidian AI (`obsidian-ai`)

<p align="center">
  <a href="#english">English</a> • <a href="#türkçe">Türkçe</a>
</p>

<a id="english"></a>

## English

Obsidian native inline AI writing and thinking assistant powered by local LLMs (`localhost` OpenAI-compatible endpoints such as Ollama or LM Studio).

### Key Features
- **Selection Pill & Inline Popover**: Highlight text to rewrite, summarize, expand, translate, or ask questions inline.
- **Vault-Aware Context**: Searches relevant notes in your vault for grounded answers.
- **Local-First Privacy**: Connects to your local LLM server by default; zero external cloud dependency required.
- **Bilingual UI**: Built-in English (`en`) and Turkish (`tr`) localization.

### Build & Install
```bash
npm ci
npx tsc --noEmit
npm run build
```
Copy `manifest.json`, `main.js`, and `styles.css` to `<your-vault>/.obsidian/plugins/obsidian-ai/`.

---

<a id="türkçe"></a>

## Türkçe

Yerel LLM sunucuları (`localhost` / Ollama / LM Studio) ile çalışan, Obsidian'a entegre satır içi yapay zekâ yazım ve düşünme asistanı.

### Özellikler
- Metin seçimiyle anında yeniden yazma, özetleme, çeviri ve soru-cevap popover'ı.
- Kasa içi arama desteği ile notlarınıza dayalı yanıtlar.
- Tamamen yerel çalışma ve yerleşik Türkçe/İngilizce arayüz.
