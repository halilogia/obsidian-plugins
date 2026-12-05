import { ItemView, WorkspaceLeaf, Notice, setIcon, ViewStateResult, TFile } from "obsidian";
import type { Session, Highlight, CockpitState, CockpitConstants, Metric, DailyUsage, ProviderQuota, SubagentGroup, SubagentInfo, TokenBreakdown, PrismTab, TimeRange } from "./types";
import { VIEW_TYPE } from "./constants";
import { openDevLogView, learnFromSession } from "./devlog_bridge";
import { generateProjectMemory, type MemoryProgress } from "./memory_generator";
import type { AICockpitSettings } from "./types";
import { forgetQuotaMemory, getAllQuotas, setQuotaMemoryDir } from "./quota_service";
import { getCommitStats, type CommitStats } from "./commit_service";
import { parseTokenBreakdownFromText, sessionCategory } from "./parsers";
import { computePrismStats, scanAntigravityTranscriptModels, scanClaudeAndCodexModels, type SessionModelInfo } from "./prism_stats";
import {
  buildHighlightIndex,
  getHighlightsForSession,
  loadHighlightsFromVault,
  saveHighlightsToVault,
  type HighlightIndex
} from "./highlight_store";
import { renderTopPanel } from "./views/heatmap_panel";
import { renderQuotaStrip } from "./views/quota_strip";
import { renderSessionCard } from "./views/session_card";
import { renderLanesView, renderStreamView } from "./views/session_list";
import { openNote, openNoteAtLine } from "./views/note_navigator";
import { t } from "./i18n";

export interface CockpitPluginHost {
  sessions: Session[];
  highlights: Highlight[];
  settings?: AICockpitSettings;
  syncFromCockpit(highlights: Highlight[]): void;
}

export class CockpitView extends ItemView {
  plugin: CockpitPluginHost;
  C: CockpitConstants;
  sessions: Session[] = [];
  heatmaps: string[] = [];
  metrics: Metric[] = [];
  dailyActivity: DailyUsage[] = [];
  quotas: ProviderQuota[] = [];
  quotasLoading: boolean = false;
  quotasEl: HTMLElement | null = null;
  commitStats: CommitStats | null = null;
  commitLoading: boolean = false;
  stamp: string = "";
  highlights: Highlight[] = [];
  highlightIndex: HighlightIndex = { bySession: new Map(), highlightedSet: new Set() };
  state: CockpitState = {
    q: "",
    agent: "ALL",
    category: "ALL",
    project: "ALL",
    view: "stream",
    heat: 1,
    chartRange: 7,
    prismTab: "overview",
    timeRange: "all",
    highlightsOnly: false,
    order: "desc"
  };
  sessionLeaf: WorkspaceLeaf | null = null;
  observer: IntersectionObserver | null = null;
  breakdownCache: Map<string, TokenBreakdown> = new Map();
  modelIndex: Map<string, SessionModelInfo> = new Map();
  breakdownLoading: boolean = false;
  scanningModels: boolean = false;
  subagentMap: Map<string, SubagentGroup> = new Map();

  topEl!: HTMLElement;
  searchEl!: HTMLInputElement;
  agentsEl!: HTMLElement;
  highlightFilterEl!: HTMLButtonElement;
  categoryEl!: HTMLSelectElement;
  projectEl!: HTMLSelectElement;
  toggleEl!: HTMLElement;
  countEl!: HTMLSpanElement;
  bodyEl!: HTMLElement;

  constructor(leaf: WorkspaceLeaf, plugin: CockpitPluginHost, constants: CockpitConstants) {
    super(leaf);
    this.plugin = plugin;
    this.C = constants;
  }

  getViewType(): string {
    return this.C?.VIEW_TYPE ?? VIEW_TYPE;
  }

  getDisplayText(): string {
    return t("view.title");
  }

  getIcon(): string {
    return "activity";
  }

  async onOpen(): Promise<void> {
    this.contentEl.empty();
    this.contentEl.addClass("aic-root");
    await this.loadHighlights();
    this.buildShell();
    await this.reload(true);
    this.registerInterval(window.setInterval(() => this.reload(false), this.C.POLL_MS));
  }

  async loadHighlights(): Promise<void> {
    this.highlights = await loadHighlightsFromVault(this.app, this.C.HIGHLIGHTS_FILE);
    this.highlightIndex = buildHighlightIndex(this.highlights);
  }

  getHighlightsFor(s: Session): Highlight[] {
    return getHighlightsForSession(this.highlightIndex, s);
  }

  syncWithPlugin(): void {
    if (this.plugin && this.plugin.highlights) {
      this.highlights = [...this.plugin.highlights];
      this.highlightIndex = buildHighlightIndex(this.highlights);
      this.renderTimeline();
    }
  }

  async saveHighlights(): Promise<void> {
    await saveHighlightsToVault(this.app, this.C.HIGHLIGHTS_FILE, this.highlights);
  }

  async removeHighlight(id: string): Promise<void> {
    const idx = this.highlights.findIndex((h) => h.id === id);
    if (idx >= 0) {
      this.highlights.splice(idx, 1);
      this.highlightIndex = buildHighlightIndex(this.highlights);
      await this.saveHighlights();
      new Notice(t("notice.highlightDeleted"));
      this.renderTimeline();
      if (this.plugin) this.plugin.syncFromCockpit(this.highlights);
    }
  }

  async onClose(): Promise<void> {
    if (this.observer) this.observer.disconnect();
  }

  async applyLocale(): Promise<void> {
    this.contentEl.empty();
    this.buildShell();
    this.searchEl.value = this.state.q;
    await this.reload(true);
    const leaf = this.leaf as any;
    if (leaf && typeof leaf.updateHeader === "function") leaf.updateHeader();
  }

  async reload(force?: boolean): Promise<void> {
    const a = this.app.vault.adapter;
    let sFile = this.C.SESSIONS_FILE;
    let [sStat, act] = await Promise.all([a.stat(sFile), a.stat(this.C.ACTIVITY_FILE)]);
    if (!sStat) {
      sFile = this.C.TIMELINE_FILE;
      sStat = await a.stat(sFile);
    }
    let actFile = this.C.ACTIVITY_FILE;
    if (!act) {
      const fallbackAct = "archives/" + this.C.ACTIVITY_FILE;
      try {
        const fallbackStat = await a.stat(fallbackAct);
        if (fallbackStat) {
          act = fallbackStat;
          actFile = fallbackAct;
        }
      } catch (e) {
        console.debug("[ai-cockpit] archives activity dosyasi bulunamadi:", e);
      }
    }
    const stamp = `${sStat ? sStat.mtime : 0}|${act ? act.mtime : 0}`;
    if (!force && stamp === this.stamp) return;
    this.stamp = stamp;
    const [rawSessions, md] = await Promise.all([
      sStat ? a.read(sFile) : "",
      act ? a.read(actFile) : ""
    ]);
    try {
      this.sessions = this.C.parseSessions(rawSessions);
      if (this.plugin) this.plugin.sessions = this.sessions;
      await this.loadSubagentMap();
    } catch (e) {
      this.sessions = [];
      console.error("[ai-cockpit] SESSIONS ayrıştırılamadı:", e);
    }
    this.heatmaps = this.C.parseHeatmaps(md);
    this.metrics = this.C.parseMetrics(md);
    this.dailyActivity = this.C.parseDailyActivity(md);
    this.fillCategories();
    this.fillProjects();
    this.fillAgents();
    this.renderTop();
    this.renderTimeline();
    void this.ensureAllBreakdowns();
    void this.ensureModelIndex();
    void this.loadQuotas(false);
    if (this.state.heat === 3) {
      void this.loadCommits(!!force);
    }
  }

  buildShell(): void {
    const root = this.contentEl;
    this.topEl = root.createDiv("aic-top");
    const bar = root.createDiv("aic-bar");
    this.searchEl = bar.createEl("input", {
      cls: "aic-search",
      attr: { type: "text", placeholder: t("cockpit.search.placeholder") }
    });
    let timer = 0;
    this.searchEl.addEventListener("input", () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => this.setState({ q: this.searchEl.value }), 120);
    });
    this.agentsEl = bar.createDiv("aic-chips");

    this.highlightFilterEl = bar.createEl("button", {
      cls: "aic-chip aic-chip-highlight",
      attr: {
        title: t("cockpit.highlightFilter.title"),
        "aria-label": t("cockpit.highlightFilter.aria")
      }
    });
    this.highlightFilterEl.innerHTML = `${this.C.SVG_HIGHLIGHTER}<span>${t("cockpit.highlightFilter.label")}</span>`;
    this.highlightFilterEl.addEventListener("click", () => {
      this.setState({ highlightsOnly: !this.state.highlightsOnly });
    });

    this.categoryEl = bar.createEl("select", { cls: "aic-select" });
    this.categoryEl.addEventListener("change", () => {
      const category = this.categoryEl.value;
      this.state.category = category;
      this.fillProjects();
      this.setState({ category, project: this.projectEl.value });
    });

    this.projectEl = bar.createEl("select", { cls: "aic-select" });
    this.projectEl.addEventListener("change", () => this.setState({ project: this.projectEl.value }));
    this.toggleEl = bar.createDiv("aic-chips");
    for (const [key, label] of [["stream", t("cockpit.view.stream")], ["lanes", t("cockpit.view.lanes")]]) {
      const b = this.toggleEl.createEl("button", { cls: "aic-chip", text: label });
      b.dataset.view = key;
      b.addEventListener("click", () => {
        if (key === "stream") {
          if (this.state.view === "stream") {
            const nextOrder = this.state.order === "asc" ? "desc" : "asc";
            this.setState({ order: nextOrder });
            new Notice(nextOrder === "asc" ? t("cockpit.order.asc") : t("cockpit.order.desc"));
          } else {
            this.setState({ view: "stream" });
          }
        } else {
          this.setState({ view: key });
        }
      });
    }

    this.countEl = bar.createSpan("aic-count");

    const devlogBtn = bar.createEl("button", {
      cls: "aic-devlog-btn",
      attr: {
        title: t("cockpit.devlog.title"),
        "aria-label": t("cockpit.devlog.aria")
      }
    });
    setIcon(devlogBtn, "book-open");
    devlogBtn.createSpan({ text: t("cockpit.devlog.label") });
    devlogBtn.addEventListener("click", () => openDevLogView(this.app));

    const memBtn = bar.createEl("button", {
      cls: "aic-devlog-btn",
      attr: {
        title: t("cockpit.memory.title"),
        "aria-label": t("cockpit.memory.label")
      }
    });
    setIcon(memBtn, "brain");
    memBtn.createSpan({ text: t("cockpit.memory.label") });

    const refresh = bar.createEl("button", { cls: "aic-icon-btn", attr: { "aria-label": t("cockpit.refresh.aria") } });
    setIcon(refresh, "refresh-cw");
    refresh.addEventListener("click", () => this.reload(true));

    const settingsBtn = bar.createEl("button", {
      cls: "aic-icon-btn",
      attr: { title: "AI Kokpit Ayarları", "aria-label": "AI Kokpit Ayarları" }
    });
    setIcon(settingsBtn, "settings");
    settingsBtn.addEventListener("click", () => {
      const setting = (this.app as any).setting;
      if (setting?.open) {
        setting.open();
        setting.openTabById?.("ai-cockpit");
      }
    });

    // Canlı hafıza üretim ilerleme çubuğu
    const memProgressWrap = root.createDiv("aic-mem-progress");
    memProgressWrap.style.display = "none";
    const memTopRow = memProgressWrap.createDiv("aic-mem-progress-top");
    const memStatusEl = memTopRow.createSpan({ cls: "aic-mem-progress-text" });
    const memPctEl = memTopRow.createSpan({ cls: "aic-mem-progress-pct" });
    const memActionBtn = memTopRow.createEl("button", { cls: "aic-mem-cancel-btn", text: "Durdur" });
    const memTrack = memProgressWrap.createDiv("aic-mem-progress-track");
    const memFill = memTrack.createDiv("aic-mem-progress-fill");

    let activeAbort: AbortController | null = null;
    const renderProgress = (p: MemoryProgress) => {
      memProgressWrap.style.display = "flex";
      memProgressWrap.removeClass("is-done", "is-error", "is-cancelled");
      const pct = p.total > 0 ? Math.min(100, Math.round((p.done / p.total) * 100)) : p.phase === "done" ? 100 : 0;
      memStatusEl.textContent = p.message;
      memPctEl.textContent = `${pct}%`;
      memFill.style.width = `${pct}%`;
      if (p.phase === "done") {
        memProgressWrap.addClass("is-done");
        memActionBtn.textContent = "Kapat";
      } else if (p.phase === "error") {
        memProgressWrap.addClass("is-error");
        memActionBtn.textContent = "Kapat";
      } else if (p.phase === "cancelled") {
        memProgressWrap.addClass("is-cancelled");
        memActionBtn.textContent = "Kapat";
      } else {
        memActionBtn.textContent = "Durdur";
      }
    };

    memActionBtn.addEventListener("click", () => {
      if (activeAbort) {
        activeAbort.abort();
        memActionBtn.textContent = "Durduruluyor...";
      } else {
        memProgressWrap.style.display = "none";
      }
    });

    memBtn.addEventListener("click", () => {
      const proj = this.state.project;
      if (!proj || proj === "ALL") {
        new Notice(t("cockpit.memory.selectProject"));
        return;
      }
      if (activeAbort) {
        new Notice("Zaten devam eden bir hafıza üretimi var.");
        return;
      }
      const projSessions = this.sessions.filter((s) => s.project === proj);
      const settings = this.plugin?.settings || { language: "auto" };
      activeAbort = new AbortController();
      void generateProjectMemory(this.app, proj, projSessions, settings, {
        signal: activeAbort.signal,
        onProgress: renderProgress
      })
        .catch((err) => {
          new Notice("Hafıza hatası: " + (err instanceof Error ? err.message : String(err)), 8000);
        })
        .finally(() => {
          activeAbort = null;
        });
    });

    this.bodyEl = root.createDiv("aic-body");
  }

  override async setState(state: any, result?: ViewStateResult): Promise<void> {
    const prevAgent = this.state.agent;
    const prevCategory = this.state.category;
    const prevProject = this.state.project;
    if (result) {
      await super.setState(state, result);
    }
    if (state && typeof state === "object") {
      Object.assign(this.state, state);
    }
    if (this.state.agent !== prevAgent || this.state.category !== prevCategory || this.state.project !== prevProject) {
      this.renderTop();
    }
    this.renderTimeline();
  }

  async openProject(projectName: string): Promise<void> {
    if (!this.sessions.length) {
      await this.reload(true);
    }
    const norm = (v: string) => v.toLowerCase().replace(/[^a-z0-9]/g, "");
    const target = norm(projectName);
    const projects = [...new Set(this.sessions.map((s) => s.project))];
    const matched =
      projects.find((p) => p.toLowerCase() === projectName.toLowerCase()) ||
      projects.find((p) => norm(p) === target) ||
      projects.find((p) => target && norm(p).includes(target));

    if (matched) {
      this.state.category = "ALL";
      this.fillProjects();
      await this.setState({ category: "ALL", project: matched, q: "", agent: "ALL", highlightsOnly: false });
    } else {
      this.state.category = "ALL";
      this.fillProjects();
      await this.setState({ category: "ALL", project: "ALL", q: projectName, agent: "ALL", highlightsOnly: false });
    }
  }

  private categoryLabel(cat: string): string {
    if (cat === "other") return t("cockpit.category.other");
    if (cat === "Genel_Sohbetler") return t("cockpit.category.general");
    return cat.charAt(0).toUpperCase() + cat.slice(1);
  }

  fillCategories(): void {
    const order = ["games", "apps", "extensions", "tools", "other", "Genel_Sohbetler"];
    const cats = [...new Set(this.sessions.map((s) => sessionCategory(s)))].sort((a, b) => {
      const ia = order.indexOf(a);
      const ib = order.indexOf(b);
      if (ia >= 0 && ib >= 0) return ia - ib;
      if (ia >= 0) return -1;
      if (ib >= 0) return 1;
      return a.localeCompare(b);
    });
    this.categoryEl.empty();
    this.categoryEl.createEl("option", { value: "ALL", text: t("cockpit.filter.allCategories") });
    for (const c of cats) this.categoryEl.createEl("option", { value: c, text: this.categoryLabel(c) });
    this.categoryEl.value = cats.includes(this.state.category || "ALL") ? this.state.category || "ALL" : "ALL";
  }

  fillProjects(): void {
    const activeCat = this.state.category || "ALL";
    const source = activeCat === "ALL" ? this.sessions : this.sessions.filter((s) => sessionCategory(s) === activeCat);
    const projects = [...new Set(source.map((s) => s.project))].sort((a, b) => a.localeCompare(b));
    this.projectEl.empty();
    this.projectEl.createEl("option", { value: "ALL", text: t("cockpit.filter.allProjects") });
    for (const p of projects) this.projectEl.createEl("option", { value: p, text: p });
    this.projectEl.value = projects.includes(this.state.project) ? this.state.project : "ALL";
  }

  fillAgents(): void {
    this.agentsEl.empty();
    for (const ag of ["ALL", ...new Set(this.sessions.map((s) => s.agent))]) {
      const b = this.agentsEl.createEl("button", { cls: "aic-chip", text: ag === "ALL" ? t("cockpit.filter.allAgents") : ag });
      b.dataset.agent = ag;
      if (ag !== "ALL") b.addClass(`aic-${this.C.agentClass(ag)}`);
      b.addEventListener("click", () => this.setState({ agent: ag }));
    }
  }

  private async ensureAllBreakdowns(): Promise<void> {
    if (this.breakdownLoading) return;
    const missing = this.sessions.filter((s) => s.rel_path && !this.breakdownCache.has(s.rel_path));
    if (!missing.length) return;
    this.breakdownLoading = true;
    const BATCH = 40;
    try {
      for (let i = 0; i < missing.length; i += BATCH) {
        const chunk = missing.slice(i, i + BATCH);
        await Promise.all(
          chunk.map(async (s) => {
            try {
              const f = this.app.vault.getAbstractFileByPath(s.rel_path);
              if (f && "extension" in f) {
                const head = (await this.app.vault.cachedRead(f as any)).slice(0, 900);
                this.breakdownCache.set(s.rel_path, parseTokenBreakdownFromText(head));
              } else {
                this.breakdownCache.set(s.rel_path, { input: 0, output: 0, cache: 0, total: 0 });
              }
            } catch {
              this.breakdownCache.set(s.rel_path, { input: 0, output: 0, cache: 0, total: 0 });
            }
          })
        );
        this.renderTop();
      }
    } finally {
      this.breakdownLoading = false;
    }
  }

  private async ensureModelIndex(): Promise<void> {
    if (this.scanningModels) return;
    this.scanningModels = true;
    this.renderTop();
    try {
      const knownMainIds = new Set<string>();
      for (const bd of this.breakdownCache.values()) {
        if (bd.sessionId) knownMainIds.add(bd.sessionId);
      }
      await Promise.all([
        scanAntigravityTranscriptModels(this.modelIndex, knownMainIds, () => {
          this.renderTop();
        }),
        scanClaudeAndCodexModels(this.modelIndex, () => {
          this.renderTop();
        })
      ]);
    } finally {
      this.scanningModels = false;
      this.renderTop();
    }
  }

  renderTop(): void {
    const activeAgent = this.state.agent || "ALL";
    const prismTab: PrismTab = this.state.prismTab || "overview";
    const timeRange: TimeRange = this.state.timeRange || "all";

    const prismStats = computePrismStats({
      sessions: this.sessions,
      breakdownCache: this.breakdownCache,
      modelIndex: this.modelIndex,
      agent: activeAgent,
      category: this.state.category || "ALL",
      project: this.state.project || "ALL",
      timeRange
    });

    this.quotasEl = renderTopPanel({
      topEl: this.topEl,
      prismStats,
      dailyActivity: this.dailyActivity,
      activeAgent,
      prismTab,
      timeRange,
      heatTab: this.state.heat,
      chartRange: this.state.chartRange === 30 ? 30 : 7,
      scanningModels: this.scanningModels,
      quotas: this.quotas,
      quotasLoading: this.quotasLoading,
      commitStats: this.commitStats,
      commitLoading: this.commitLoading,
      onChangePrismTab: (tab) => {
        this.state.prismTab = tab;
        this.renderTop();
      },
      onChangeTimeRange: (range) => {
        this.state.timeRange = range;
        this.renderTop();
      },
      onChangeHeatTab: (tab) => {
        this.state.heat = tab;
        if (tab === 3 && !this.commitStats && !this.commitLoading) {
          void this.loadCommits(false);
        }
        this.renderTop();
      },
      onChangeChartRange: (range) => {
        this.state.chartRange = range;
        this.renderTop();
      },
      onSelectDate: (date) => {
        const next = this.state.q === date ? "" : date;
        this.searchEl.value = next;
        this.setState({ q: next });
      },
      onRefreshQuotas: () => void this.loadQuotas(true)
    });
  }

  private async loadSubagentMap(): Promise<void> {
    const next = new Map<string, SubagentGroup>();
    const readmes = this.app.vault
      .getFiles()
      .filter((f) => /\/subagents\/[^/]+\/README\.md$/i.test(f.path));

    await Promise.all(
      readmes.map(async (readme) => {
        const parentFolder = readme.parent;
        if (!parentFolder) return;
        const txt = await this.app.vault.cachedRead(readme);
        const m = txt.match(/\*\*Ebeveyn Oturum:\*\*\s*\[\[([^|\]]+)/);
        if (!m) return;
        const baseParts = parentFolder.path.split("/");
        for (const seg of m[1].trim().split("/")) {
          if (seg === "..") baseParts.pop();
          else if (seg && seg !== ".") baseParts.push(seg);
        }
        let parentRel = baseParts.join("/");
        if (!parentRel.toLowerCase().endsWith(".md")) parentRel += ".md";

        const items: SubagentInfo[] = parentFolder.children
          .filter((c): c is TFile => c instanceof TFile && c.extension === "md" && c.name.toLowerCase() !== "readme.md")
          .sort((a, b) => a.name.localeCompare(b.name))
          .map((c) => ({
            title: c.basename.replace(/^\d+-(?:btw_)?/, "").replace(/_/g, " "),
            path: c.path
          }));

        if (items.length > 0) {
          next.set(parentRel, { readmePath: readme.path, items });
        }
      })
    );
    this.subagentMap = next;
  }

  private async loadCommits(force = false): Promise<void> {
    if (this.commitLoading) return;
    this.commitLoading = true;
    if (this.state.heat === 3) this.renderTop();
    try {
      this.commitStats = await getCommitStats(force);
    } catch (e) {
      console.debug("[ai-cockpit] Commit verisi alınamadı:", e);
    } finally {
      this.commitLoading = false;
      if (this.state.heat === 3) this.renderTop();
    }
  }

  private async loadQuotas(force = false): Promise<void> {
    if (this.quotasLoading) return;
    const basePath = (this.app?.vault?.adapter as any)?.getBasePath?.();
    if (basePath) {
      const cfgDir = this.app.vault.configDir || ".obsidian";
      setQuotaMemoryDir(`${basePath}/${cfgDir}/plugins/ai-cockpit`);
    }
    this.quotasLoading = true;
    this.refreshQuotaStrip();
    try {
      this.quotas = await getAllQuotas(force);
    } catch (e) {
      console.debug("[ai-cockpit] Kota verisi alınamadı:", e);
    } finally {
      this.quotasLoading = false;
      this.refreshQuotaStrip();
    }
  }

  private refreshQuotaStrip(): void {
    if (!this.quotasEl) return;
    renderQuotaStrip(this.quotasEl, {
      quotas: this.quotas,
      loading: this.quotasLoading,
      onRefresh: () => void this.loadQuotas(true),
      onForget: (memoryKey) => {
        this.quotas = forgetQuotaMemory(memoryKey);
        this.refreshQuotaStrip();
      }
    });
  }

  renderTimeline(): void {
    if (this.categoryEl) {
      const cat = this.state.category || "ALL";
      const hasCat = Array.from(this.categoryEl.options).some((o) => o.value === cat);
      this.categoryEl.value = hasCat ? cat : "ALL";
    }
    if (this.projectEl) {
      const hasOpt = Array.from(this.projectEl.options).some((o) => o.value === this.state.project);
      this.projectEl.value = hasOpt ? this.state.project : "ALL";
    }
    if (this.searchEl && this.searchEl.value !== this.state.q) {
      this.searchEl.value = this.state.q;
    }
    for (const child of Array.from(this.agentsEl.children)) {
      const b = child as HTMLElement;
      b.toggleClass("is-active", b.dataset.agent === this.state.agent);
    }
    for (const child of Array.from(this.toggleEl.children)) {
      const b = child as HTMLElement;
      const isStream = b.dataset.view === "stream";
      b.toggleClass("is-active", b.dataset.view === this.state.view);
      if (isStream) {
        const isAsc = this.state.order === "asc";
        const iconSvg = isAsc ? this.C.SVG_ARROW_UP : this.C.SVG_ARROW_DOWN;
        b.innerHTML = `<span>${t("cockpit.view.stream")}</span> ${iconSvg}`;
        b.setAttribute(
          "title",
          isAsc ? t("cockpit.stream.titleAsc") : t("cockpit.stream.titleDesc")
        );
      }
    }
    if (this.highlightFilterEl) this.highlightFilterEl.toggleClass("is-active", !!this.state.highlightsOnly);

    const list = this.C.filterSessions(this.sessions, {
      ...this.state,
      highlightedSet: this.highlightIndex.highlightedSet
    });

    if (this.state.highlightsOnly) {
      this.countEl.setText(t("cockpit.count.highlights", { sessions: list.length, highlights: this.highlights.length }));
    } else {
      this.countEl.setText(t("cockpit.count.sessions", { sessions: list.length }));
    }

    if (this.observer) this.observer.disconnect();
    this.bodyEl.empty();
    this.bodyEl.scrollTop = 0;
    if (!list.length) {
      const emptyMsg = this.state.highlightsOnly
        ? t("cockpit.empty.noHighlights")
        : this.sessions.length
        ? t("cockpit.empty.noMatch")
        : t("cockpit.empty.noSessions", { file: this.C.TIMELINE_FILE });
      this.bodyEl.createDiv({ cls: "aic-empty", text: emptyMsg });
      return;
    }

    const renderCard = (parent: HTMLElement, s: Session, showProject: boolean) => {
      const subagents = this.subagentMap.get(s.rel_path) || this.subagentMap.get(`${s.rel_path}/${s.chat_file}`);
      renderSessionCard(parent, {
        session: s,
        showProject,
        highlights: this.getHighlightsFor(s),
        subagents,
        onOpenNote: (...paths) => void openNote(this.app, ...paths),
        onOpenNoteAtLine: (filePath, line, text) => void openNoteAtLine(this.app, filePath, line, text),
        onLearn: (session, hls) => learnFromSession(this.app, session, hls)
      });
    };

    if (this.state.view === "stream") {
      this.observer = renderStreamView(this.bodyEl, list, {
        dayChunk: this.C.DAY_CHUNK,
        renderCard
      });
    } else {
      renderLanesView(this.bodyEl, list, renderCard);
    }
  }
}
