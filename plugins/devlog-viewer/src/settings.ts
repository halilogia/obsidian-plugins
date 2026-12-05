// DevLog Viewer Ayarlari
import { App, Plugin, PluginSettingTab, Setting } from "obsidian";
import { LangPref, setLangPref, t } from "./i18n";

export interface DevLogSettings {
  language: LangPref;
}

export interface DevLogPluginHost extends Plugin {
  settings: DevLogSettings;
  saveSettings(): Promise<void>;
  refreshViews(): void;
}

export const DEFAULT_SETTINGS: DevLogSettings = {
  language: "auto"
};

export class DevLogSettingTab extends PluginSettingTab {
  plugin: DevLogPluginHost;

  constructor(app: App, plugin: DevLogPluginHost) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    new Setting(containerEl)
      .setName(t("settings.language.name"))
      .setDesc(t("settings.language.desc"))
      .addDropdown((dropdown) => {
        dropdown.addOption("auto", t("settings.language.auto"));
        dropdown.addOption("tr", t("settings.language.tr"));
        dropdown.addOption("en", t("settings.language.en"));
        dropdown.setValue(this.plugin.settings.language ?? "auto");
        dropdown.onChange(async (value) => {
          this.plugin.settings.language = value as LangPref;
          await this.plugin.saveSettings();
          setLangPref(this.plugin.settings.language);
          this.display();
          this.plugin.refreshViews();
        });
      });
  }
}
