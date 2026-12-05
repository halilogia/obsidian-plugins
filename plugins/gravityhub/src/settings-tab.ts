import fs from 'node:fs';
import { App, Notice, PluginSettingTab, Setting } from 'obsidian';
import { setLangPref, t, type LangPref } from './i18n';
import type GravityHubPlugin from './main';
import { DEFAULT_ARCHIVE_FOLDERS, DEFAULT_ROOT } from './settings';

export class GravityHubSettingTab extends PluginSettingTab {
  private readonly plugin: GravityHubPlugin;

  constructor(app: App, plugin: GravityHubPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    new Setting(containerEl)
      .setName(t('settings.language.name'))
      .setDesc(t('settings.language.desc'))
      .addDropdown((dropdown) => {
        dropdown
          .addOption('auto', t('settings.language.auto'))
          .addOption('tr', t('settings.language.tr'))
          .addOption('en', t('settings.language.en'))
          .setValue(this.plugin.settings.language ?? 'auto')
          .onChange(async (value) => {
            this.plugin.settings.language = (value as LangPref) ?? 'auto';
            setLangPref(this.plugin.settings.language);
            // Language only repaints the app; reloading the view would drop the current page.
            await this.plugin.saveSettings({ reload: false });
            this.display();
          });
      });

    new Setting(containerEl)
      .setName(t('settings.rootPath.name'))
      .setDesc(t('settings.rootPath.desc'))
      .addText((text) => {
        text
          .setPlaceholder(DEFAULT_ROOT)
          .setValue(this.plugin.settings.rootPath)
          .onChange((value) => {
            this.plugin.settings.rootPath = value.trim() || DEFAULT_ROOT;
          });
        text.inputEl.style.width = '100%';
      })
      .addButton((button) => {
        button
          .setButtonText(t('settings.save'))
          .setCta()
          .onClick(async () => {
            const rootPath = this.plugin.settings.rootPath;
            if (!fs.existsSync(rootPath)) {
              new Notice(t('settings.rootNotFound', { path: rootPath }));
              return;
            }
            await this.plugin.saveSettings();
          });
      })
      .addButton((button) => {
        button.setButtonText(t('settings.default')).onClick(async () => {
          this.plugin.settings.rootPath = DEFAULT_ROOT;
          await this.plugin.saveSettings();
          this.display();
        });
      });

    new Setting(containerEl)
      .setName(t('settings.archive.name'))
      .setDesc(t('settings.archive.desc'))
      .addText((text) => {
        text
          .setPlaceholder(DEFAULT_ARCHIVE_FOLDERS.join(', '))
          .setValue(this.plugin.settings.archiveFolders.join(', '))
          .onChange((value) => {
            const folders = value
              .split(',')
              .map((item) => item.trim())
              .filter(Boolean);
            this.plugin.settings.archiveFolders = folders.length ? folders : DEFAULT_ARCHIVE_FOLDERS;
          });
        text.inputEl.style.width = '100%';
      })
      .addButton((button) => {
        button
          .setButtonText(t('settings.save'))
          .setCta()
          .onClick(async () => {
            await this.plugin.saveSettings();
          });
      });

    new Setting(containerEl)
      .setName(t('settings.rules.name'))
      .setDesc(t('settings.rules.desc'));
  }
}
