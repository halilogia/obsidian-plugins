// DevLog ItemView Orchestrator
import { ItemView, WorkspaceLeaf, Notice } from "obsidian";
import { t } from "./i18n";
import { SVG_ICONS } from "./icons";
import { DevLogEntry } from "./types";
import { buildViewShellHtml } from "./view_shell";
import { initTheme, toggleTheme as toggleViewTheme } from "./theme_controller";
import { loadDevLogEntries, openDevLogNote, switchToCockpitView } from "./vault_loader";
import { FilterBar } from "./filter_bar";
import { MetroRail } from "./metro_rail";
import { TimelineController } from "./timeline_controller";
import { SearchModal } from "./search_modal";
import { ImageModal } from "./image_modal";

export const VIEW_TYPE = "devlog-view";
export { SVG_ICONS };

export class DevLogView extends ItemView {
  allEntries: DevLogEntry[] = [];
  currentTimeRange: string = "month";
  currentProject: string = "all";
  currentTag: string = "all";
  searchQuery: string = "";

  private filterBar: FilterBar;
  private metroRail: MetroRail;
  private timeline: TimelineController;
  private searchModal: SearchModal;
  private imageModal: ImageModal;

  private onScrollBound: () => void;
  private onKeyDownBound: (e: KeyboardEvent) => void;

  constructor(leaf: WorkspaceLeaf) {
    super(leaf);

    this.metroRail = new MetroRail(this.contentEl);
    this.imageModal = new ImageModal(this.contentEl);

    this.filterBar = new FilterBar(this.contentEl, {
      onTimeRangeChange: (timeRange) => {
        this.currentTimeRange = timeRange;
        this.renderFilters();
        this.renderTimeline();
      },
      onProjectChange: (project) => {
        this.currentProject = project;
        this.renderTimeline();
      },
      onTagChange: (tag) => {
        this.currentTag = tag;
        this.renderTimeline();
      }
    });

    this.timeline = new TimelineController(this.contentEl, this.metroRail, {
      onOpenNote: (path) => void openDevLogNote(this.app, path),
      onOpenImage: (url, caption) => this.imageModal.open(url, caption),
      onTagClick: (tag) => {
        this.currentTag = tag;
        this.filterBar.renderTagFilters(this.allEntries, this.currentTimeRange, this.currentTag);
        this.renderTimeline();
      },
      onResetFilters: () => {
        this.currentTimeRange = "all";
        this.currentProject = "all";
        this.currentTag = "all";
        this.searchQuery = "";
        this.filterBar.updateActiveTimePill(this.currentTimeRange);
        this.renderFilters();
        this.renderTimeline();
      }
    });

    this.searchModal = new SearchModal(
      this.contentEl,
      () => this.allEntries,
      (entry) => this.selectSearchResult(entry)
    );

    this.onScrollBound = () => this.metroRail.updateActiveStop();
    this.onKeyDownBound = (e: KeyboardEvent) => this.handleGlobalKeyDown(e);
  }

  getViewType(): string { return VIEW_TYPE; }
  getDisplayText(): string { return "DevLog"; }
  getIcon(): string { return "file-text"; }

  async onOpen(): Promise<void> {
    this.contentEl.empty();
    this.contentEl.addClass("devlog-view-root");
    this.contentEl.innerHTML = buildViewShellHtml();

    this.initEventListeners();
    await this.reloadEntries();
  }

  async onClose(): Promise<void> {
    this.timeline.disconnect();
    this.contentEl.removeEventListener("scroll", this.onScrollBound);
    window.removeEventListener("keydown", this.onKeyDownBound);
  }

  onVaultChange(_file: any): void {
    // Vault scanning is disabled.
  }

  private initEventListeners(): void {
    this.contentEl.addEventListener("scroll", this.onScrollBound, { passive: true });
    window.addEventListener("keydown", this.onKeyDownBound);

    const toCockpitBtn = this.contentEl.querySelector("#devlogToCockpitBtn");
    if (toCockpitBtn) {
      toCockpitBtn.addEventListener("click", () => switchToCockpitView(this.app));
    }

    const reloadBtn = this.contentEl.querySelector("#devlogReloadBtn");
    if (reloadBtn) {
      reloadBtn.addEventListener("click", async () => {
        new Notice(t("notice.rescanning"));
        await this.reloadEntries();
        new Notice(t("notice.scanDone", { count: this.allEntries.length }));
      });
    }

    initTheme(this.contentEl);

    const searchTrigger = this.contentEl.querySelector("#devlogSearchTrigger");
    if (searchTrigger) {
      searchTrigger.addEventListener("click", () => this.openSearchModal());
    }

    this.filterBar.initToggleListener();
    this.searchModal.init();
    this.imageModal.init();
  }

  toggleTheme(): void {
    toggleViewTheme(this.contentEl);
  }

  private handleGlobalKeyDown(e: KeyboardEvent): void {
    const activeEl = document.activeElement;
    const tagName = activeEl ? activeEl.tagName : "";
    if ((e.ctrlKey && e.key.toLowerCase() === "k") || (e.key === "/" && !["INPUT", "TEXTAREA"].includes(tagName))) {
      e.preventDefault();
      this.openSearchModal();
      return;
    }
    if (e.key === "Escape") {
      this.searchModal.close();
      this.imageModal.close();
    }
  }

  async reloadEntries(): Promise<void> {
    this.allEntries = await loadDevLogEntries(this.app);
    this.filterBar.renderTimeFilters(this.allEntries, this.currentTimeRange);
    this.renderFilters();
    this.renderTimeline();

    const countEl = this.contentEl.querySelector("#devlogEntryCount");
    if (countEl) {
      countEl.textContent = t("view.footer.count", { count: this.allEntries.length });
    }
  }

  private renderFilters(): void {
    this.currentProject = this.filterBar.renderProjectAndTagFilters(this.allEntries, {
      timeRange: this.currentTimeRange,
      project: this.currentProject,
      tag: this.currentTag
    });
  }

  private renderTimeline(): void {
    this.timeline.render(this.allEntries, {
      project: this.currentProject,
      tag: this.currentTag,
      query: this.searchQuery,
      timeRange: this.currentTimeRange
    });
  }

  openSearchModal(query: string = ""): void {
    this.searchModal.open(query || this.searchQuery || "");
  }

  private selectSearchResult(entry: DevLogEntry): void {
    this.currentProject = "all";
    this.currentTag = "all";
    this.searchQuery = "";
    this.filterBar.updateActiveProjectPill(this.currentProject);
    this.renderTimeline();

    setTimeout(() => {
      this.timeline.scrollToEntry(entry.meta.id);
    }, 60);
  }
}
