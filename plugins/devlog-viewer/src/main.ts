// DevLog Obsidian Plugin
import { Plugin, WorkspaceLeaf } from "obsidian";
import { DevLogView, VIEW_TYPE } from "./devlog_view";
import { setLangPref, t } from "./i18n";
import { DEFAULT_SETTINGS, DevLogSettingTab, DevLogSettings } from "./settings";
import {
  parseFrontmatter,
  fallbackYamlParse,
  renderInline,
  markdownToHtml,
  parseDevLogContent,
  sortEntries,
  filterEntries,
  isWithinTimeRange,
  highlightText,
  formatNumber
} from "./helpers";

export default class DevLogPlugin extends Plugin {
  static __test = {
    parseFrontmatter,
    fallbackYamlParse,
    markdownToHtml,
    renderInline,
    parseDevLogContent,
    sortEntries,
    filterEntries,
    isWithinTimeRange,
    highlightText,
    formatNumber
  };

  settings: DevLogSettings = { ...DEFAULT_SETTINGS };

  async onload(): Promise<void> {
    await this.loadSettings();
    setLangPref(this.settings.language ?? "auto");

    this.registerView(VIEW_TYPE, (leaf) => new DevLogView(leaf));

    this.addRibbonIcon("file-text", t("plugin.ribbon"), () => {
      void this.activateView(true);
    });

    this.addCommand({
      id: "open-devlog-view",
      name: t("cmd.open"),
      callback: () => { void this.activateView(true); },
    });

    this.addCommand({
      id: "open-devlog-tab-force",
      name: t("cmd.openNewTab"),
      callback: () => { void this.activateView(true); },
    });

    this.addCommand({
      id: "open-devlog-split",
      name: t("cmd.openSplit"),
      callback: () => { void this.activateView(false); },
    });

    this.addCommand({
      id: "toggle-devlog-theme",
      name: t("cmd.toggleTheme"),
      callback: () => {
        const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE);
        for (const leaf of leaves) {
          if (leaf.view && typeof (leaf.view as any).toggleTheme === "function") {
            (leaf.view as any).toggleTheme();
          }
        }
      },
    });

    this.addSettingTab(new DevLogSettingTab(this.app, this));
  }

  async loadSettings(): Promise<void> {
    const data = await this.loadData();
    this.settings = Object.assign({}, DEFAULT_SETTINGS, data);
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }

  refreshViews(): void {
    const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE);
    if (leaves.length === 0) return;
    for (const leaf of leaves) {
      try {
        leaf.detach();
      } catch (e) {
        console.debug("[DevLog] Detach leaf error:", e);
      }
    }
    void this.activateView(true);
  }

  async activateView(inTab: boolean = true): Promise<void> {
    const existingLeaves = this.app.workspace.getLeavesOfType(VIEW_TYPE);
    if (inTab) {
      await this.activateInTab(existingLeaves);
      return;
    }
    await this.activateInSplit(existingLeaves);
  }

  private async activateInTab(existingLeaves: WorkspaceLeaf[]): Promise<void> {
    const { workspace } = this.app;
    const cockpitLeaves = workspace.getLeavesOfType("ai-cockpit-view");
    const cockpitLeaf = cockpitLeaves.length > 0 ? cockpitLeaves[0] : null;
    const targetParent = (cockpitLeaf && (cockpitLeaf as any).parent) ? (cockpitLeaf as any).parent : null;

    if (targetParent) {
      const siblingDevlog = existingLeaves.find((l) => (l as any).parent === targetParent);
      if (siblingDevlog) {
        workspace.setActiveLeaf(siblingDevlog, { focus: true });
        workspace.revealLeaf(siblingDevlog);
        this.collapseRightSplit();
        return;
      }
    }

    for (const l of existingLeaves) {
      try {
        l.detach();
      } catch (e) {
        console.debug("[DevLog] Detach leaf error:", e);
      }
    }

    let newLeaf: any = null;
    if (targetParent && typeof (workspace as any).createLeafInParent === "function") {
      try {
        newLeaf = (workspace as any).createLeafInParent(targetParent, targetParent.children.length);
      } catch (e) {
        console.debug("[DevLog] createLeafInParent fallback:", e);
        newLeaf = null;
      }
    }
    if (!newLeaf) {
      newLeaf = (workspace as any).getLeaf("tab");
    }

    await newLeaf.setViewState({ type: VIEW_TYPE, active: true });
    workspace.setActiveLeaf(newLeaf, { focus: true });
    workspace.revealLeaf(newLeaf);
    this.collapseRightSplit();
  }

  private async activateInSplit(existingLeaves: WorkspaceLeaf[]): Promise<void> {
    const { workspace } = this.app;
    let leaf: any = existingLeaves[0];
    if (!leaf) {
      const rightLeaf = workspace.getRightLeaf(false);
      leaf = rightLeaf || workspace.getLeaf(true);
      await leaf.setViewState({ type: VIEW_TYPE, active: true });
    }

    if (leaf) {
      workspace.setActiveLeaf(leaf, { focus: true });
      workspace.revealLeaf(leaf);
    }
  }

  private collapseRightSplit(): void {
    const rightSplit = (this.app.workspace as any).rightSplit;
    if (rightSplit && typeof rightSplit.collapse === "function") {
      rightSplit.collapse();
    }
  }
}

export const __test = DevLogPlugin.__test;
