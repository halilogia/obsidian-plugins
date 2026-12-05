import { App, PluginSettingTab, Setting } from "obsidian";
import type ThreeSpaceGraphPlugin from "./main";

export type SpaceGraphTheme = "blackhole" | "stars";

export interface ThreeSpaceGraphSettings {
  theme: SpaceGraphTheme;
}

export const DEFAULT_SETTINGS: ThreeSpaceGraphSettings = {
  theme: "blackhole",
};

export class ThreeSpaceGraphSettingTab extends PluginSettingTab {
  plugin: ThreeSpaceGraphPlugin;

  constructor(app: App, plugin: ThreeSpaceGraphPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    new Setting(containerEl)
      .setName("Grafik Teması")
      .setDesc(
        "3D Uzay Grafiği görünümünü seçin: Interstellar Karadelik (Gargantua) veya Yıldız / Galaksi."
      )
      .addDropdown((dropdown) =>
        dropdown
          .addOption("blackhole", "Karadelik (Gargantua)")
          .addOption("stars", "Yıldız / Galaksi")
          .setValue(this.plugin.settings.theme)
          .onChange(async (value) => {
            this.plugin.settings.theme = value as SpaceGraphTheme;
            await this.plugin.saveSettings();
            this.plugin.applyThemeToViews();
          })
      );
  }
}
