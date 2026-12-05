import { Plugin, WorkspaceLeaf } from "obsidian";
import { SPACE_GRAPH_VIEW_TYPE, SpaceGraphView } from "./space_view";
import {
  DEFAULT_SETTINGS,
  ThreeSpaceGraphSettings,
  ThreeSpaceGraphSettingTab,
} from "./settings";

export default class ThreeSpaceGraphPlugin extends Plugin {
  settings: ThreeSpaceGraphSettings = { ...DEFAULT_SETTINGS };
  private swapping = new WeakSet<WorkspaceLeaf>();

  async onload(): Promise<void> {
    await this.loadSettings();

    this.registerView(
      SPACE_GRAPH_VIEW_TYPE,
      (leaf) => new SpaceGraphView(leaf, () => this.settings.theme)
    );

    this.addSettingTab(new ThreeSpaceGraphSettingTab(this.app, this));

    this.addRibbonIcon("orbit", "3D Uzay Grafiği (Three.js)", () => {
      void this.activateView();
    });

    this.addCommand({
      id: "open-three-space-graph",
      name: "3D Uzay Grafiğini Aç (Three.js)",
      callback: () => {
        void this.activateView();
      },
    });

    // Obsidian'ın varsayılan Grafik Görünümü ("graph") açıldığında otomatik Three.js 3D Uzay Grafiği'ne çevir
    this.app.workspace.onLayoutReady(() => {
      void this.replaceDefaultGraphs();
    });

    this.registerEvent(
      this.app.workspace.on("layout-change", () => {
        void this.replaceDefaultGraphs();
      })
    );

    this.registerEvent(
      this.app.workspace.on("active-leaf-change", (leaf) => {
        if (leaf) void this.maybeReplaceLeaf(leaf);
      })
    );
  }

  private async replaceDefaultGraphs(): Promise<void> {
    const leaves = this.app.workspace.getLeavesOfType("graph");
    for (const leaf of leaves) {
      await this.maybeReplaceLeaf(leaf);
    }
  }

  private async maybeReplaceLeaf(leaf: WorkspaceLeaf): Promise<void> {
    if (this.swapping.has(leaf)) return;
    if (leaf.view?.getViewType() !== "graph") return;
    this.swapping.add(leaf);
    try {
      await leaf.setViewState({ type: SPACE_GRAPH_VIEW_TYPE, active: true });
    } finally {
      this.swapping.delete(leaf);
    }
  }

  onunload(): void {
    this.app.workspace.detachLeavesOfType(SPACE_GRAPH_VIEW_TYPE);
  }

  async activateView(): Promise<void> {
    const { workspace } = this.app;
    let leaf = workspace.getLeavesOfType(SPACE_GRAPH_VIEW_TYPE)[0];
    if (!leaf) {
      leaf = workspace.getLeaf("tab");
      await leaf.setViewState({ type: SPACE_GRAPH_VIEW_TYPE, active: true });
    }
    workspace.revealLeaf(leaf);
  }

  async loadSettings(): Promise<void> {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, (await this.loadData()) ?? {});
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }

  applyThemeToViews(): void {
    const leaves = this.app.workspace.getLeavesOfType(SPACE_GRAPH_VIEW_TYPE);
    for (const leaf of leaves) {
      (leaf.view as SpaceGraphView).setTheme?.(this.settings.theme);
    }
  }
}
