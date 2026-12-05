import { formatTokenCount, getAgentPalette } from "../parsers";
import { t } from "../i18n";
import { buildDynamicHeatmapSvgString, PETER_PAN_TOKENS } from "../prism_stats";
import { renderTokenChart } from "./token_chart";
import { renderCommitChart } from "./commit_chart";
import { renderQuotaStrip } from "./quota_strip";
import { renderModelsPanel } from "./models_panel";
import type { CommitStats } from "../commit_service";
import type { DailyUsage, PrismStats, PrismTab, ProviderQuota, TimeRange } from "../types";

export interface TopPanelOptions {
  topEl: HTMLElement;
  prismStats: PrismStats;
  dailyActivity: DailyUsage[];
  activeAgent: string;
  prismTab: PrismTab;
  timeRange: TimeRange;
  heatTab: number;
  chartRange: 7 | 30;
  scanningModels: boolean;
  quotas: ProviderQuota[];
  quotasLoading: boolean;
  commitStats: CommitStats | null;
  commitLoading: boolean;
  onChangePrismTab: (tab: PrismTab) => void;
  onChangeTimeRange: (range: TimeRange) => void;
  onChangeHeatTab: (tab: number) => void;
  onChangeChartRange: (range: 7 | 30) => void;
  onSelectDate: (date: string) => void;
  onRefreshQuotas: () => void;
}

export function renderTopPanel(opts: TopPanelOptions): HTMLElement | null {
  const {
    topEl,
    prismStats,
    dailyActivity,
    activeAgent,
    prismTab,
    timeRange,
    heatTab,
    chartRange,
    scanningModels,
    quotas,
    quotasLoading,
    commitStats,
    commitLoading,
    onChangePrismTab,
    onChangeTimeRange,
    onChangeHeatTab,
    onChangeChartRange,
    onSelectDate,
    onRefreshQuotas
  } = opts;

  topEl.empty();
  const palette = getAgentPalette(activeAgent);

  // 1. Obsidian Prism Üst Navigasyon: Genel bakış | Modeller | Kotalar  +  Tümü | 30 gün | 7 gün
  const prismNav = topEl.createDiv("aic-prism-nav");
  const primaryTabs = prismNav.createDiv("aic-prism-tabs");
  const tabDefs: [PrismTab, string][] = [
    ["overview", t("prism.tab.overview")],
    ["models", t("prism.tab.models")],
    ["quotas", t("prism.tab.quotas")]
  ];
  for (const [key, label] of tabDefs) {
    const btn = primaryTabs.createEl("button", { cls: "aic-prism-tab", text: label });
    btn.toggleClass("is-active", prismTab === key);
    btn.addEventListener("click", () => onChangePrismTab(key));
  }

  const rangeGroup = prismNav.createDiv("aic-prism-ranges");
  const rangeDefs: [TimeRange, string][] = [
    ["all", t("prism.range.all")],
    ["30d", t("prism.range.30d")],
    ["7d", t("prism.range.7d")]
  ];
  for (const [key, label] of rangeDefs) {
    const btn = rangeGroup.createEl("button", { cls: "aic-prism-range", text: label });
    btn.toggleClass("is-active", timeRange === key);
    btn.addEventListener("click", () => onChangeTimeRange(key));
  }

  // Kotalar sekmesi
  if (prismTab === "quotas") {
    const quotasEl = topEl.createDiv("aic-quotas aic-quotas-full");
    renderQuotaStrip(quotasEl, { quotas, loading: quotasLoading, onRefresh: onRefreshQuotas });
    return quotasEl;
  }

  // Modeller sekmesi
  if (prismTab === "models") {
    renderModelsPanel(topEl, prismStats, scanningModels);
    return null;
  }

  // 2. Genel bakış: 6 KPI Kartı (Obsidian Prism 3x2 grid)
  const kpiGrid = topEl.createDiv("aic-kpi-grid");
  const addKpi = (title: string, value: string, sub?: string) => {
    const card = kpiGrid.createDiv("aic-kpi-card");
    card.createDiv({ cls: "aic-kpi-label", text: title });
    card.createDiv({ cls: "aic-kpi-value", text: value });
    if (sub) card.createDiv({ cls: "aic-kpi-sub", text: sub });
  };

  addKpi(t("prism.kpi.sessions"), prismStats.sessions.toLocaleString());
  addKpi(
    t("prism.kpi.messages"),
    prismStats.messages.toLocaleString(),
    t("prism.kpi.promptsSub", { prompts: prismStats.prompts.toLocaleString() })
  );

  let tokSub = t("prism.kpi.inOutCache", {
    io: formatTokenCount(prismStats.inputTokens + prismStats.outputTokens),
    cache: formatTokenCount(prismStats.cacheTokens)
  });
  if (prismStats.swarmTokens > 0 && prismStats.totalTokens > 0) {
    const swarmPct = Math.round((prismStats.swarmTokens / prismStats.totalTokens) * 100);
    const mainPct = Math.max(0, 100 - swarmPct);
    tokSub = t("prism.kpi.mainSwarm", { main: mainPct, swarm: swarmPct });
  }
  addKpi(t("prism.kpi.totalTokens"), formatTokenCount(prismStats.totalTokens), tokSub);

  addKpi(
    t("prism.kpi.activeDays"),
    prismStats.activeDays.toLocaleString(),
    prismStats.peakDate !== "-" ? t("prism.kpi.peakSub", { date: prismStats.peakDate }) : undefined
  );

  addKpi(
    t("prism.kpi.cacheHit"),
    prismStats.cacheHitRate !== null ? `${prismStats.cacheHitRate.toFixed(1)}%` : "—",
    t("prism.kpi.localOnly")
  );

  const fav = prismStats.favoriteModel;
  const favTotal = prismStats.models.reduce((s, m) => s + m.total, 0) || 1;
  const favShare = fav ? Math.round((fav.total / favTotal) * 100) : 0;
  addKpi(
    t("prism.kpi.favModel"),
    fav ? fav.displayName : "—",
    fav
      ? t("prism.kpi.modelCalls", { calls: fav.calls.toLocaleString(), share: favShare })
      : scanningModels
        ? t("prism.kpi.scanning")
        : t("prism.kpi.noModel")
  );

  // 3. Görselleştirme Seçici (Prompt | Token | Grafik | Commit)
  const head = topEl.createDiv("aic-top-head");
  const tabsWrap = head.createDiv("aic-top-tabs");
  const tabs = tabsWrap.createDiv("aic-chips");
  const vizTabs: [number, string][] = [
    [0, t("heatmap.prompt")],
    [1, t("heatmap.token")],
    [2, t("heatmap.graph")],
    [3, t("heatmap.commit")]
  ];
  for (const [idx, label] of vizTabs) {
    const b = tabs.createEl("button", { cls: "aic-chip", text: label });
    b.toggleClass("is-active", idx === heatTab);
    b.addEventListener("click", () => onChangeHeatTab(idx));
  }

  if (heatTab === 2 || heatTab === 3) {
    const rangeChips = tabsWrap.createDiv("aic-chips aic-range-chips");
    ([7, 30] as const).forEach((days) => {
      const label = days === 7 ? t("chart.range.7d") : t("chart.range.30d");
      const rb = rangeChips.createEl("button", { cls: "aic-chip aic-chip-sub", text: label });
      rb.toggleClass("is-active", chartRange === days);
      rb.addEventListener("click", () => onChangeChartRange(days));
    });
  }

  if (heatTab === 3) {
    const metricsEl = head.createDiv("aic-metrics");
    const commitMetrics: [string, string][] = [
      ["metrics.commitTotal", commitStats ? t("chart.commit.count", { count: commitStats.totalYear }) : "—"],
      ["metrics.commitToday", commitStats ? t("chart.commit.count", { count: commitStats.todayCount }) : "—"],
      ["metrics.daily", commitStats ? t("chart.commit.perDay", { avg: commitStats.avgPerActiveDay.toFixed(1) }) : "—"],
      ["metrics.peak", commitStats && commitStats.peakCount > 0 ? `${commitStats.peakDate} (${commitStats.peakCount})` : "—"]
    ];
    for (const [k, v] of commitMetrics) {
      const m = metricsEl.createDiv("aic-metric");
      m.createSpan({ cls: "aic-metric-k", text: t(k) });
      m.createSpan({ cls: "aic-metric-v", text: v });
    }
    renderCommitChart(topEl, {
      commitStats,
      loading: commitLoading,
      palette,
      chartRange,
      onSelectDate
    });
  } else if (heatTab === 2) {
    renderTokenChart(topEl, {
      dailyActivity,
      filteredTokens: prismStats.dailyTokens,
      filteredPrompts: prismStats.dailyPrompts,
      palette,
      activeAgent: "FILTERED",
      chartRange,
      onSelectDate
    });
  } else {
    // Dinamik, güncel SVG Isı Haritası
    const weeks = timeRange === "7d" ? 8 : timeRange === "30d" ? 12 : 52;
    const svgStr = buildDynamicHeatmapSvgString({
      dailyTokens: prismStats.dailyTokens,
      dailyPrompts: prismStats.dailyPrompts,
      mode: heatTab === 1 ? "token" : "prompt",
      agent: activeAgent,
      weeks
    });
    const wrap = topEl.createDiv("aic-heat");
    const svg = new DOMParser().parseFromString(svgStr, "image/svg+xml").documentElement;
    if (svg.nodeName.toLowerCase() === "svg") {
      wrap.appendChild(document.importNode(svg, true));
      wrap.addEventListener("click", (ev: MouseEvent) => {
        const target = ev.target as HTMLElement;
        const rect = target && target.closest ? target.closest("rect.day") : null;
        const dAttr = rect?.getAttribute("data-date");
        if (dAttr) onSelectDate(dAttr);
      });
    }
  }

  // Peter Pan token eşdeğeri alt yazısı
  if (prismStats.totalTokens > 0) {
    const peterCount = Math.round(prismStats.totalTokens / PETER_PAN_TOKENS);
    topEl.createDiv({
      cls: "aic-peter-pan",
      text: t("prism.peterPan", { count: peterCount.toLocaleString() })
    });
  }

  const quotasEl = topEl.createDiv("aic-quotas");
  renderQuotaStrip(quotasEl, { quotas, loading: quotasLoading, onRefresh: onRefreshQuotas });
  return quotasEl;
}
