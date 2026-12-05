import { App, Plugin, PluginSettingTab, Setting } from "obsidian";
import type { ObsidianAISettings, PluginHost } from "./types";
import { setLangPref, t, type LangPref } from "./i18n";

export const DEFAULT_SETTINGS: ObsidianAISettings = {
  language: "auto",
  apiUrl: "http://localhost:1234/v1",
  model: "qwen3.5-4b",
  temperature: 0.7,
  enableSpaceTrigger: true,
  enableSelectionPill: true,
  enableSlashTrigger: true,
  enableQuoteShortcut: true,
  vaultSearchMaxFiles: 4
};

export class ObsidianAISettingTab extends PluginSettingTab {
  plugin: PluginHost;

  constructor(app: App, plugin: Plugin & PluginHost) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    containerEl.createEl("h2", { text: t("settings.title") });

    new Setting(containerEl)
      .setName(t("settings.language.name"))
      .setDesc(t("settings.language.desc"))
      .addDropdown((dropdown) =>
        dropdown
          .addOption("auto", t("settings.language.auto"))
          .addOption("tr", t("settings.language.tr"))
          .addOption("en", t("settings.language.en"))
          .setValue(this.plugin.settings.language ?? "auto")
          .onChange(async (val) => {
            this.plugin.settings.language = val as LangPref;
            await this.plugin.saveSettings();
            setLangPref(this.plugin.settings.language);
            this.plugin.applyLanguageChange();
            this.display();
          })
      );

    new Setting(containerEl)
      .setName(t("settings.apiUrl.name"))
      .setDesc(t("settings.apiUrl.desc"))
      .addText((text) =>
        text
          .setPlaceholder("http://localhost:1234/v1")
          .setValue(this.plugin.settings.apiUrl)
          .onChange(async (val) => {
            this.plugin.settings.apiUrl = val.trim();
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName(t("settings.model.name"))
      .setDesc(t("settings.model.desc"))
      .addText((text) =>
        text
          .setPlaceholder("qwen3.5-4b")
          .setValue(this.plugin.settings.model)
          .onChange(async (val) => {
            this.plugin.settings.model = val.trim();
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName(t("settings.temperature.name"))
      .setDesc(t("settings.temperature.desc"))
      .addSlider((slider) =>
        slider
          .setLimits(0, 1, 0.1)
          .setValue(this.plugin.settings.temperature)
          .setDynamicTooltip()
          .onChange(async (val) => {
            this.plugin.settings.temperature = val;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName(t("settings.vaultSearch.name"))
      .setDesc(t("settings.vaultSearch.desc"))
      .addSlider((slider) =>
        slider
          .setLimits(1, 10, 1)
          .setValue(this.plugin.settings.vaultSearchMaxFiles || 4)
          .setDynamicTooltip()
          .onChange(async (val) => {
            this.plugin.settings.vaultSearchMaxFiles = val;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName(t("settings.spaceTrigger.name"))
      .setDesc(t("settings.spaceTrigger.desc"))
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.enableSpaceTrigger)
          .onChange(async (val) => {
            this.plugin.settings.enableSpaceTrigger = val;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName(t("settings.selectionPill.name"))
      .setDesc(t("settings.selectionPill.desc"))
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.enableSelectionPill)
          .onChange(async (val) => {
            this.plugin.settings.enableSelectionPill = val;
            await this.plugin.saveSettings();
            if (!val) {
              this.plugin.hideFloatingPill();
            }
          })
      );

    new Setting(containerEl)
      .setName(t("settings.slashTrigger.name"))
      .setDesc(t("settings.slashTrigger.desc"))
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.enableSlashTrigger)
          .onChange(async (val) => {
            this.plugin.settings.enableSlashTrigger = val;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName(t("settings.quoteShortcut.name"))
      .setDesc(t("settings.quoteShortcut.desc"))
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.enableQuoteShortcut)
          .onChange(async (val) => {
            this.plugin.settings.enableQuoteShortcut = val;
            await this.plugin.saveSettings();
          })
      );
  }
}
