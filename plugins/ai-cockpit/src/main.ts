import {
  Plugin,
  MarkdownView,
  Notice,
  Editor,
  Menu,
  MarkdownPostProcessorContext
} from "obsidian";
import { CockpitView } from "./cockpit_view";
import { buildLearningDevLogContent, extractChatSummary } from "./devlog_bridge";
import { parseMemoryUpdatesJson, buildMemoryIndex } from "./memory_generator";
import { computePrismStats, buildDynamicHeatmapSvgString } from "./prism_stats";
import { parseTokenBreakdownFromText, normalizeModelName } from "./parsers";
import {
  getAllQuotas,
  formatResetCountdown,
  mergeWithQuotaMemory,
  isWindowResetElapsed,
  formatRelativeTime
} from "./quota_service";
import { t, setLangPref, type LangPref } from "./i18n";
import {
  VIEW_TYPE,
  SESSIONS_FILE,
  HIGHLIGHTS_FILE,
  TIMELINE_FILE,
  ACTIVITY_FILE,
  POLL_MS,
  DAY_CHUNK,
  METRICS,
  SVG_HIGHLIGHTER,
  SVG_PEN,
  SVG_ARROW_DOWN,
  SVG_ARROW_UP,
  SVG_FOLDER_ICON
} from "./constants";
import {
  parseSessions,
  parseHeatmaps,
  parseTokenAmount,
  parseDailyActivity,
  parseMetrics,
  parseHighlights,
  findSessionForFile,
  agentClass,
  readableDate,
  filterSessions,
  sessionCategory
} from "./parsers";
import {
  parseLocalFilePath,
  resolveActualFilePath,
  revealItemInOS,
  openPathInOS,
  revealVaultFolder
} from "./os_bridge";
import { loadHighlightsFromVault, saveHighlightsToVault } from "./highlight_store";
import { AICockpitSettingTab } from "./settings";
import type {
  Session,
  Highlight,
  CockpitConstants,
  AICockpitSettings
} from "./types";

export {
  VIEW_TYPE,
  SESSIONS_FILE,
  HIGHLIGHTS_FILE,
  TIMELINE_FILE,
  ACTIVITY_FILE,
  POLL_MS,
  DAY_CHUNK,
  METRICS,
  SVG_HIGHLIGHTER,
  SVG_PEN,
  SVG_ARROW_DOWN,
  SVG_ARROW_UP,
  parseSessions,
  parseHeatmaps,
  parseTokenAmount,
  parseDailyActivity,
  parseMetrics,
  parseHighlights,
  findSessionForFile,
  agentClass,
  readableDate,
  filterSessions,
  parseLocalFilePath,
  resolveActualFilePath,
  revealItemInOS,
  openPathInOS,
  revealVaultFolder,
  mergeWithQuotaMemory,
  isWindowResetElapsed,
  formatRelativeTime
};

export const COCKPIT_CONSTANTS: CockpitConstants = {
  VIEW_TYPE,
  SESSIONS_FILE,
  HIGHLIGHTS_FILE,
  TIMELINE_FILE,
  ACTIVITY_FILE,
  POLL_MS,
  DAY_CHUNK,
  METRICS,
  SVG_HIGHLIGHTER,
  SVG_PEN,
  SVG_ARROW_DOWN,
  SVG_ARROW_UP,
  parseSessions,
  parseHeatmaps,
  parseMetrics,
  parseDailyActivity,
  parseTokenAmount,
  parseHighlights,
  findSessionForFile,
  agentClass,
  readableDate,
  filterSessions
};

/* ---------- Eklenti Ana Sınıfı ---------- */
export default class AICockpitPlugin extends Plugin {
  sessions: Session[] = [];
  highlights: Highlight[] = [];
  floatHighlighterEl: HTMLElement | null = null;
  settings: AICockpitSettings = { language: "auto" };

  async onload(): Promise<void> {
    await this.loadSettings();
    setLangPref(this.settings.language ?? "auto");
    await this.loadHighlights();
    this.registerView(VIEW_TYPE, (leaf) => {
      try {
        return new CockpitView(leaf, this, COCKPIT_CONSTANTS);
      } catch (err) {
        new Notice(
          "AI Kokpit görünüm hatası: " + (err instanceof Error ? err.message : String(err)),
          12000
        );
        throw err;
      }
    });
    this.addSettingTab(new AICockpitSettingTab(this.app, this));
    this.addRibbonIcon("activity", t("ribbon.title"), () => this.activate());
    this.addCommand({ id: "open-cockpit", name: t("command.openCockpit"), callback: () => this.activate() });

    // 1. Kısayol Komutu: Ctrl+Shift+H / Cmd+Shift+H ile Fosforlu Vurgulama
    this.addCommand({
      id: "toggle-fosforlu-highlight",
      name: t("command.toggleHighlight"),
      editorCallback: (editor: Editor, view: MarkdownView) => {
        this.toggleSelectionHighlight(editor, view);
      },
      hotkeys: [{ modifiers: ["Mod", "Shift"], key: "H" }]
    });

    // 2. Sağ Tık Editör Menüsü (Context Menu)
    this.registerEvent(
      this.app.workspace.on("editor-menu", (menu: Menu, editor: Editor, view: MarkdownView) => {
        const sel = editor.getSelection();
        if (sel && sel.trim().length > 0) {
          const isWrapped = sel.trim().startsWith("==") && sel.trim().endsWith("==");
          menu.addItem((item) => {
            item
              .setTitle(isWrapped ? t("menu.highlight.remove") : t("menu.highlight.add"))
              .setIcon("highlighter")
              .onClick(() => {
                this.toggleSelectionHighlight(editor, view);
              });
          });
        }
      })
    );

    // Sağ Tık URL/Bağlantı Menüsü
    this.registerEvent(
      this.app.workspace.on("url-menu", (menu: Menu, url: string) => {
        if (!url) return;
        const localPath = parseLocalFilePath(url);
        if (!localPath) return;

        const fileName = localPath.split("\\").pop() || t("file.unnamed");

        menu.addItem((item) => {
          item
            .setTitle(t("menu.revealInExplorer", { name: fileName }))
            .setIcon("folder")
            .setSection("action")
            .onClick(() => {
              revealItemInOS(localPath, this.app);
            });
        });

        menu.addItem((item) => {
          item
            .setTitle(t("menu.openWithDefaultApp"))
            .setIcon("external-link")
            .setSection("action")
            .onClick(() => {
              openPathInOS(localPath, this.app);
            });
        });
      })
    );

    // Klasör Açma Protokolü
    this.registerObsidianProtocolHandler("ai-cockpit-folder", (params) => {
      const folder = params.path || params.folder;
      if (folder) {
        revealVaultFolder(this.app, folder, params.os === "true");
      }
    });

    // Proje Mesajlarını Açma Protokolü
    this.registerObsidianProtocolHandler("ai-cockpit-project", (params) => {
      const project = params.project || params.repo;
      if (project) {
        void this.openProjectMessages(project);
      }
    });

    // Tıklama Olay Dinleyicisi
    if (typeof document !== "undefined") {
      this.registerDomEvent(document, "click", (evt: MouseEvent) => {
        const target = evt.target as HTMLElement;
        if (!target) return;
        const pill = target.closest(".aic-folder-pill") as HTMLElement;
        const extBtn = target.closest(".aic-ext-icon") as HTMLElement;
        const aLink = target.closest("a") as HTMLElement;

        if (extBtn) {
          evt.preventDefault();
          evt.stopPropagation();
          const folder = extBtn.dataset.folder || (extBtn.closest(".aic-folder-pill") as HTMLElement)?.dataset.folder;
          if (folder) revealVaultFolder(this.app, folder, true);
          return;
        }

        if (pill) {
          evt.preventDefault();
          evt.stopPropagation();
          const folder = pill.dataset.folder;
          if (folder) {
            revealVaultFolder(this.app, folder, evt.ctrlKey || evt.metaKey);
          }
          return;
        }

        if (aLink) {
          const href = aLink.getAttribute("href") || "";
          const localPath = parseLocalFilePath(href);
          if (localPath) {
            evt.preventDefault();
            evt.stopPropagation();
            if (evt.ctrlKey || evt.metaKey) {
              revealItemInOS(localPath, this.app);
            } else {
              openPathInOS(localPath, this.app);
            }
            return;
          }

          if (href.startsWith("obsidian://ai-cockpit-folder?") || href.includes("ai-cockpit-folder")) {
            evt.preventDefault();
            evt.stopPropagation();
            const m = href.match(/[?&](?:path|folder)=([^&]+)/);
            if (m) {
              revealVaultFolder(this.app, decodeURIComponent(m[1]), evt.ctrlKey || evt.metaKey);
            }
          }
        }
      });
    }

    // Markdown Post Processor
    this.registerMarkdownPostProcessor((el: HTMLElement, _ctx: MarkdownPostProcessorContext) => {
      const items = el.querySelectorAll("li, p");
      items.forEach((item) => {
        if (item.querySelector(".aic-folder-pill")) return;
        const text = item.innerHTML;
        const match = text.match(/(<strong>\s*Proje\s*:\s*<\/strong>\s*)(?:<code>)?([A-Za-z0-9_.-]+)(?:<\/code>)?/i);
        if (match) {
          const fullPrefix = match[1];
          const projName = match[2];
          const pillHtml = fullPrefix + '<span class="aic-folder-pill" data-folder="' + projName + '" title="' + t("folder.pillTitle") + '">' + SVG_FOLDER_ICON + ' ' + projName + ' <span class="aic-ext-icon" data-folder="' + projName + '" title="' + t("folder.pillExtTitle") + '">^</span></span>';
          item.innerHTML = text.replace(match[0], pillHtml);
        }
      });
    });

    this.app.workspace.onLayoutReady(() => this.activate(false));
  }

  async loadHighlights(): Promise<void> {
    this.highlights = await loadHighlightsFromVault(this.app, HIGHLIGHTS_FILE);
  }

  async saveHighlights(): Promise<void> {
    await saveHighlightsToVault(this.app, HIGHLIGHTS_FILE, this.highlights);
  }

  async toggleSelectionHighlight(editor: Editor, view?: MarkdownView): Promise<void> {
    if (!editor) return;
    const sel = editor.getSelection();
    if (!sel || !sel.trim()) return;

    const file = view && view.file;
    const filePath = file ? file.path : "";
    const trimmed = sel.trim();
    const isWrapped = trimmed.startsWith("==") && trimmed.endsWith("==") && trimmed.length >= 4;

    if (isWrapped) {
      const inner = trimmed.slice(2, -2);
      editor.replaceSelection(inner);
      await this.removeHighlightByText(filePath, inner);
      new Notice(t("notice.highlightRemoved"));
    } else {
      editor.replaceSelection(`==${sel}==`);
      const cursor = editor.getCursor();
      const line = cursor ? cursor.line : 0;
      await this.addHighlight({
        filePath,
        text: trimmed,
        line
      });
      new Notice(t("notice.highlightAdded"));
    }
  }

  async addHighlight({ filePath, text, line }: { filePath: string; text: string; line: number }): Promise<void> {
    const session = findSessionForFile(this.sessions, filePath);
    const sessionPath = session ? session.rel_path : (filePath ? filePath.split("/").slice(0, -1).join("/") : "");
    const hl: Highlight = {
      id: "hl_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
      rel_path: filePath,
      session_path: sessionPath,
      folder: session ? session.folder : "",
      project: session ? session.project : "",
      agent: session ? session.agent : t("common.user"),
      date: session ? session.date : new Date().toISOString().slice(0, 10),
      title: session ? session.title : (filePath ? filePath.split("/").pop()?.replace(/\.md$/, "") || "" : ""),
      text: text,
      line: line,
      created_at: Date.now()
    };
    this.highlights.unshift(hl);
    await this.saveHighlights();
    this.refreshCockpitViews();
  }

  async removeHighlightByText(filePath: string, text: string): Promise<void> {
    const clean = text.trim();
    const idx = this.highlights.findIndex((h) => (!filePath || h.rel_path === filePath) && h.text.trim() === clean);
    if (idx >= 0) {
      this.highlights.splice(idx, 1);
      await this.saveHighlights();
      this.refreshCockpitViews();
    }
  }

  syncFromCockpit(highlights: Highlight[]): void {
    this.highlights = highlights;
    this.refreshCockpitViews();
  }

  async loadSettings(): Promise<void> {
    const data = await this.loadData();
    this.settings = Object.assign({ language: "auto" as LangPref }, data);
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }

  refreshLocale(): void {
    const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE);
    for (const leaf of leaves) {
      const view = leaf.view as any;
      if (view && typeof view.applyLocale === "function") view.applyLocale();
    }
  }

  refreshCockpitViews(): void {
    const ws = this.app.workspace;
    const leaves = ws.getLeavesOfType(VIEW_TYPE);
    for (const leaf of leaves) {
      if (leaf.view && typeof (leaf.view as any).syncWithPlugin === "function") {
        (leaf.view as any).syncWithPlugin();
      }
    }
  }

  hideFloatHighlighter(): void {}

  onunload(): void {
    if (this.floatHighlighterEl) {
      this.floatHighlighterEl.remove();
      this.floatHighlighterEl = null;
    }
  }

  async activate(reveal = true): Promise<void> {
    const ws = this.app.workspace;
    const existing = ws.getLeavesOfType(VIEW_TYPE)[0];
    if (existing) {
      if (reveal) {
        const anyExisting = existing as any;
        if (anyExisting.tabHeaderEl && typeof anyExisting.tabHeaderEl.click === "function") {
          anyExisting.tabHeaderEl.click();
        }
        if (anyExisting.parent && typeof anyExisting.parent.selectTab === "function") {
          anyExisting.parent.selectTab(existing);
        }
        ws.setActiveLeaf(existing, { focus: true });
        ws.revealLeaf(existing);
      }
      return;
    }
    const leaf = ws.getLeaf("tab");
    await leaf.setViewState({ type: VIEW_TYPE, active: true });
    if (typeof (leaf as any).setPinned === "function") (leaf as any).setPinned(true);
    ws.revealLeaf(leaf);
  }

  async openProjectMessages(projectName: string): Promise<void> {
    await this.activate(true);
    const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE);
    for (const leaf of leaves) {
      const view = leaf.view as any;
      if (view && typeof view.openProject === "function") {
        await view.openProject(projectName);
      }
    }
  }
}

export const __test = {
  parseSessions,
  parseHeatmaps,
  parseMetrics,
  parseDailyActivity,
  parseTokenAmount,
  filterSessions,
  sessionCategory,
  agentClass,
  readableDate,
  parseHighlights,
  findSessionForFile,
  buildLearningDevLogContent,
  extractChatSummary,
  parseMemoryUpdatesJson,
  buildMemoryIndex,
  setLangPref,
  translate: t,
  getAllQuotas,
  formatResetCountdown,
  parseTokenBreakdownFromText,
  normalizeModelName,
  computePrismStats,
  buildDynamicHeatmapSvgString
};
