import { Notice, Plugin, type WorkspaceLeaf } from 'obsidian';
import { setLangPref, t } from './i18n';
import { DEFAULT_SETTINGS, type GravityHubSettings } from './settings';
import { GravityHubSettingTab } from './settings-tab';
import { GravityHubView, VIEW_TYPE } from './view';

export default class GravityHubPlugin extends Plugin {
  settings: GravityHubSettings = DEFAULT_SETTINGS;

  async onload(): Promise<void> {
    await this.loadSettings();
    setLangPref(this.settings.language ?? 'auto');

    this.registerView(VIEW_TYPE, (leaf: WorkspaceLeaf) => new GravityHubView(leaf, this));

    this.addRibbonIcon('git-branch', t('plugin.title'), () => {
      void this.openView();
    });

    this.addCommand({
      id: 'open-repos',
      name: t('plugin.command.open'),
      callback: () => {
        void this.openView();
      },
    });

    this.addSettingTab(new GravityHubSettingTab(this.app, this));
  }

  onunload(): void {
    this.app.workspace.detachLeavesOfType(VIEW_TYPE);
  }

  async loadSettings(): Promise<void> {
    const stored = (await this.loadData()) as Partial<GravityHubSettings> | null;
    this.settings = { ...DEFAULT_SETTINGS, ...(stored ?? {}) };
  }

  async saveSettings(options: { reload?: boolean } = {}): Promise<void> {
    await this.saveData(this.settings);
    if (options.reload === false) return;
    this.app.workspace.detachLeavesOfType(VIEW_TYPE);
    await this.openView();
    new Notice(t('plugin.notice.root', { path: this.settings.rootPath }));
  }

  async openView(): Promise<void> {
    const { workspace } = this.app;
    const existing = workspace.getLeavesOfType(VIEW_TYPE)[0];

    if (existing) {
      try {
        await workspace.revealLeaf(existing);
        return;
      } catch (error) {
        console.warn('[gravityhub] stale view leaf, reopening:', error);
        workspace.detachLeavesOfType(VIEW_TYPE);
      }
    }

    let leaf;
    try {
      leaf = workspace.getLeaf('tab');
    } catch {
      // Saved workspaces can lose their tab group; fall back to a fresh leaf.
      leaf = workspace.getLeaf(true);
    }

    await leaf.setViewState({ type: VIEW_TYPE, active: true });
    await workspace.revealLeaf(leaf);
  }
}
