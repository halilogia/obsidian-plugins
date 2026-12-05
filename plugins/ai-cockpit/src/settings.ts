import { App, Notice, Plugin, PluginSettingTab, Setting } from "obsidian";
import { spawn } from "child_process";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { t, setLangPref, type LangPref } from "./i18n";
import { requestJson } from "./memory_generator";
import type { AICockpitSettings, MemoryProviderId } from "./types";

const PROVIDER_PRESETS: Record<
  MemoryProviderId,
  { label: string; defaultModel: string; models: string[]; defaultUrl?: string; defaultCharLimit: number }
> = {
  opencode: {
    label: "OpenCode CLI (Ücretsiz Modeller)",
    defaultModel: "opencode/deepseek-v4.1-flash-free",
    models: [
      "opencode/deepseek-v4.1-flash-free",
      "opencode/mimo-v2.6-flash-free",
      "opencode/flint-40b-free",
      "opencode/nemotron-3.5-lightning-free",
      "opencode/hy4-flash-free",
      "openrouter/google/gemma-4-31b-it:free"
    ],
    defaultCharLimit: 70000
  },
  codex: {
    label: "Codex CLI (En Ucuz / Hızlı Model)",
    defaultModel: "gpt-6-luna",
    models: ["gpt-6-luna", "gpt-5.6-luna", "gpt-5.6-terra", "gpt-6.1-sol"],
    defaultCharLimit: 180000
  },
  gemini: {
    label: "Google Gemini API",
    defaultModel: "gemini-2.5-flash",
    models: ["gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-2.5-pro", "gemini-2.0-flash"],
    defaultCharLimit: 240000
  },
  anthropic: {
    label: "Anthropic Claude API",
    defaultModel: "claude-sonnet-4-20250514",
    models: ["claude-sonnet-4-20250514", "claude-3-5-haiku-20241022", "claude-opus-4-20250514"],
    defaultCharLimit: 150000
  },
  openai: {
    label: "OpenAI / Uyumlu API (DeepSeek, OpenRouter, Groq...)",
    defaultModel: "gpt-4o-mini",
    models: ["gpt-4o-mini", "gpt-4o", "deepseek-chat", "deepseek-reasoner"],
    defaultUrl: "https://api.openai.com/v1/chat/completions",
    defaultCharLimit: 90000
  },
  lmstudio: {
    label: "LM Studio (Yerel - Port 1234)",
    defaultModel: "",
    models: [],
    defaultUrl: "http://localhost:1234/v1/chat/completions",
    defaultCharLimit: 12000
  },
  local: {
    label: "Ollama (Yerel - Port 11434)",
    defaultModel: "qwen2.5:14b",
    models: ["qwen2.5:14b", "qwen2.5:7b", "llama3.1:8b", "gemma3:12b"],
    defaultUrl: "http://localhost:11434/v1/chat/completions",
    defaultCharLimit: 20000
  }
};

function deriveModelsUrl(chatUrl: string): string {
  const clean = chatUrl.trim().replace(/\/+$/, "");
  if (clean.endsWith("/chat/completions")) {
    return clean.slice(0, -"/chat/completions".length) + "/models";
  }
  if (clean.endsWith("/v1")) {
    return clean + "/models";
  }
  return clean + "/v1/models";
}

function fetchCodexCachedModels(): string[] {
  const cachePath = path.join(os.homedir(), ".codex", "models_cache.json");
  if (!fs.existsSync(cachePath)) return PROVIDER_PRESETS.codex.models;
  const raw = JSON.parse(fs.readFileSync(cachePath, "utf8"));
  const list = Array.isArray(raw?.models) ? raw.models : [];
  const slugs = list.map((m: any) => m?.slug).filter((s: any) => typeof s === "string" && s.length > 0);
  // En düşük/hızlı luna modellerini üste al
  return slugs.sort((a: string, b: string) => {
    const aLuna = /luna/i.test(a) ? 0 : 1;
    const bLuna = /luna/i.test(b) ? 0 : 1;
    return aLuna - bLuna;
  });
}

async function fetchOpenCodeFreeModels(): Promise<string[]> {
  return await new Promise<string[]>((resolve, reject) => {
    const child = spawn("opencode", ["models"], {
      stdio: ["ignore", "pipe", "pipe"],
      shell: true,
      windowsHide: true
    });
    let out = "";
    let err = "";
    const timer = setTimeout(() => {
      try { child.kill(); } catch { /* ignore */ }
      reject(new Error("opencode models zaman aşımı"));
    }, 15000);
    child.stdout?.on("data", (d) => { out += d.toString(); });
    child.stderr?.on("data", (d) => { err += d.toString(); });
    child.on("error", (e) => { clearTimeout(timer); reject(e); });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (code !== 0 && !out.trim()) {
        reject(new Error(err.trim() || `opencode exit ${code}`));
        return;
      }
      const list = out
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l && /free/i.test(l));
      resolve(list);
    });
  });
}

async function fetchOpenAICompatibleModels(chatUrl: string, apiKey?: string): Promise<string[]> {
  const url = deriveModelsUrl(chatUrl);
  const headers: Record<string, string> = {};
  if (apiKey) headers["Authorization"] = `Bearer ${apiKey}`;
  const data = await requestJson(url, { method: "GET", headers });
  const list = Array.isArray(data?.data) ? data.data : Array.isArray(data?.models) ? data.models : [];
  return list
    .map((m: any) => (typeof m === "string" ? m : m?.id || m?.name || ""))
    .filter((id: string) => Boolean(id));
}

export interface SettingsPluginHost extends Plugin {
  settings: AICockpitSettings;
  saveSettings(): Promise<void>;
  refreshLocale(): void;
}

export class AICockpitSettingTab extends PluginSettingTab {
  plugin: SettingsPluginHost;
  private discoveredModels: Record<string, string[]> = {};
  private lastProbeError: string | null = null;

  constructor(app: App, plugin: SettingsPluginHost) {
    super(app, plugin);
    this.plugin = plugin;
  }

  private async probeModels(provider: MemoryProviderId, baseUrl: string, apiKey?: string, silent: boolean = false): Promise<void> {
    try {
      const models =
        provider === "opencode"
          ? await fetchOpenCodeFreeModels()
          : provider === "codex"
            ? fetchCodexCachedModels()
            : await fetchOpenAICompatibleModels(baseUrl, apiKey);
      this.discoveredModels[provider] = models;
      this.lastProbeError = models.length ? null : "Yüklü model bulunamadı.";
      if (models.length && (!this.plugin.settings.memoryModel || !models.includes(this.plugin.settings.memoryModel))) {
        this.plugin.settings.memoryModel = models[0];
        await this.plugin.saveSettings();
      }
      if (!silent) {
        new Notice(models.length ? `${models.length} model bulundu.` : "Sunucuda yüklü model bulunamadı.");
      }
    } catch (err) {
      this.lastProbeError = err instanceof Error ? err.message : String(err);
      if (!silent) {
        new Notice(`Modeller alınamadı: ${this.lastProbeError}`);
      }
    }
    this.display();
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    new Setting(containerEl)
      .setName(t("settings.language.name"))
      .setDesc(t("settings.language.desc"))
      .addDropdown((dd) => {
        dd.addOption("auto", t("settings.language.auto"));
        dd.addOption("tr", t("settings.language.tr"));
        dd.addOption("en", t("settings.language.en"));
        dd.setValue(this.plugin.settings.language ?? "auto");
        dd.onChange(async (value) => {
          this.plugin.settings.language = value as LangPref;
          await this.plugin.saveSettings();
          setLangPref(this.plugin.settings.language);
          this.plugin.refreshLocale();
          this.display();
        });
      });

    containerEl.createEl("h3", { text: "Anthropic Memory Üreticisi (Doğrudan API)" });

    const rawProvider = this.plugin.settings.memoryProvider as string | undefined;
    const provider: MemoryProviderId =
      rawProvider && rawProvider in PROVIDER_PRESETS ? (rawProvider as MemoryProviderId) : "gemini";
    const preset = PROVIDER_PRESETS[provider];
    const apiKeys = this.plugin.settings.memoryApiKeys ?? {};
    const effectiveUrl =
      this.plugin.settings.memoryBaseUrl || this.plugin.settings.memoryLocalUrl || preset.defaultUrl || "";

    // LM Studio / Ollama seçiliyken henüz taranmadıysa arka planda otomatik tara
    if ((provider === "lmstudio" || provider === "local") && !(provider in this.discoveredModels)) {
      this.discoveredModels[provider] = [];
      void this.probeModels(provider, effectiveUrl, undefined, true);
    }

    const dynamicList = this.discoveredModels[provider] || [];
    const modelOptions = dynamicList.length ? dynamicList : preset.models;
    const currentModel = this.plugin.settings.memoryModel || modelOptions[0] || preset.defaultModel;

    new Setting(containerEl)
      .setName("Hafıza Sağlayıcısı")
      .setDesc("Proje sohbetlerinden MEMORY.md üretirken kullanılacak doğrudan API veya yerel model")
      .addDropdown((dd) => {
        (Object.keys(PROVIDER_PRESETS) as MemoryProviderId[]).forEach((id) => {
          dd.addOption(id, PROVIDER_PRESETS[id].label);
        });
        dd.setValue(provider);
        dd.onChange(async (value) => {
          const next = value as MemoryProviderId;
          this.plugin.settings.memoryProvider = next;
          this.lastProbeError = null;
          if (PROVIDER_PRESETS[next].defaultUrl) {
            this.plugin.settings.memoryBaseUrl = PROVIDER_PRESETS[next].defaultUrl;
          }
          const nextModels = this.discoveredModels[next];
          this.plugin.settings.memoryModel =
            (nextModels && nextModels[0]) || PROVIDER_PRESETS[next].defaultModel || "";
          await this.plugin.saveSettings();
          this.display();
        });
      });

    if (provider !== "local" && provider !== "lmstudio" && provider !== "opencode" && provider !== "codex") {
      new Setting(containerEl)
        .setName("API Anahtarı")
        .setDesc(`${preset.label} için API Key`)
        .addText((txt) => {
          txt.inputEl.type = "password";
          txt.setPlaceholder("sk-... / AIza...")
            .setValue(apiKeys[provider] ?? "")
            .onChange(async (value) => {
              if (!this.plugin.settings.memoryApiKeys) {
                this.plugin.settings.memoryApiKeys = {};
              }
              this.plugin.settings.memoryApiKeys[provider] = value.trim();
              await this.plugin.saveSettings();
            });
        });
    }

    const supportsDiscovery =
      provider === "lmstudio" ||
      provider === "local" ||
      provider === "openai" ||
      provider === "opencode" ||
      provider === "codex";
    const modelDesc =
      provider === "lmstudio" || provider === "local"
        ? dynamicList.length
          ? `Sunucudan ${dynamicList.length} model bulundu.`
          : this.lastProbeError
            ? `Sunucu taranamadı (${this.lastProbeError}). LM Studio/Ollama sunucusunun açık olduğundan emin olup yenileyebilirsin.`
            : "Sunucudaki yüklü modeller taranıyor..."
        : provider === "opencode"
          ? dynamicList.length
            ? `OpenCode üzerinden ${dynamicList.length} ücretsiz model bulundu.`
            : "Hazır ücretsiz modellerden seçebilir veya 'Modelleri Ara' ile OpenCode listesini çekebilirsin."
          : provider === "codex"
            ? "Varsayılan en ucuz/hızlı güncel model (gpt-6-luna) seçili; istersen Codex önbelleğinden diğer modelleri çekebilirsin."
            : "Önerilen modellerden seçebilir veya aşağıdan özel model adı girebilirsin";

    const modelSetting = new Setting(containerEl)
      .setName(supportsDiscovery ? "Model Seç (Sunucudan Tara)" : "Hazır Model Seç")
      .setDesc(modelDesc)
      .addDropdown((dd) => {
        if (modelOptions.length === 0) {
          dd.addOption("__custom__", "Model bulunamadı — aşağıdan gir veya tara");
        } else {
          modelOptions.forEach((m) => dd.addOption(m, m));
          dd.addOption("__custom__", "Özel model (aşağıdan gir)");
        }
        dd.setValue(modelOptions.includes(currentModel) ? currentModel : "__custom__");
        dd.onChange(async (value) => {
          if (value !== "__custom__") {
            this.plugin.settings.memoryModel = value;
            await this.plugin.saveSettings();
            this.display();
          }
        });
      });

    if (supportsDiscovery) {
      modelSetting.addButton((btn) => {
        btn.setButtonText("Modelleri Ara")
          .setTooltip(
            provider === "opencode"
              ? "opencode models ile ücretsiz modelleri tara"
              : `${deriveModelsUrl(effectiveUrl)} adresinden modelleri çek`
          )
          .onClick(async () => {
            await this.probeModels(provider, effectiveUrl, apiKeys[provider], false);
          });
      });
    }

    new Setting(containerEl)
      .setName("Model Adı")
      .setDesc("Kullanılacak tam model kimliği")
      .addText((txt) => {
        txt.setPlaceholder(preset.defaultModel || "model-id")
          .setValue(currentModel)
          .onChange(async (value) => {
            this.plugin.settings.memoryModel = value.trim();
            await this.plugin.saveSettings();
          });
      });

    const charLimits = this.plugin.settings.memoryCharLimits ?? {};
    new Setting(containerEl)
      .setName("Grup Karakter Limiti (Bu Sağlayıcı İçin)")
      .setDesc(`Tek seferde gönderilecek maksimum karakter (varsayılan: ${preset.defaultCharLimit.toLocaleString("tr-TR")})`)
      .addText((txt) => {
        txt.setPlaceholder(String(preset.defaultCharLimit))
          .setValue(charLimits[provider] ? String(charLimits[provider]) : "")
          .onChange(async (value) => {
            if (!this.plugin.settings.memoryCharLimits) {
              this.plugin.settings.memoryCharLimits = {};
            }
            const parsed = parseInt(value.trim(), 10);
            if (!isNaN(parsed) && parsed >= 2000) {
              this.plugin.settings.memoryCharLimits[provider] = parsed;
            } else {
              delete this.plugin.settings.memoryCharLimits[provider];
            }
            await this.plugin.saveSettings();
          });
      });

    if (provider === "lmstudio" || provider === "local" || provider === "openai") {
      const fallbackUrl = preset.defaultUrl || "http://localhost:1234/v1/chat/completions";
      new Setting(containerEl)
        .setName("API Base URL")
        .setDesc("OpenAI uyumlu chat completions adresi (LM Studio, Ollama, DeepSeek, OpenRouter)")
        .addText((txt) => {
          txt.setPlaceholder(fallbackUrl)
            .setValue(effectiveUrl || fallbackUrl)
            .onChange(async (value) => {
              this.plugin.settings.memoryBaseUrl = value.trim() || fallbackUrl;
              await this.plugin.saveSettings();
            });
        });
    }
  }
}
