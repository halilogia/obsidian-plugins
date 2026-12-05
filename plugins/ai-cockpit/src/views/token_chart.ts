import { formatTokenCount, readableDate, shiftIsoDate } from "../parsers";
import { t } from "../i18n";
import type { DailyUsage } from "../types";

export interface TokenChartOptions {
  dailyActivity: DailyUsage[];
  filteredTokens: Map<string, number>;
  filteredPrompts: Map<string, number>;
  palette: string[];
  activeAgent: string;
  chartRange: 7 | 30;
  onSelectDate: (date: string) => void;
}

export function renderTokenChart(container: HTMLElement, opts: TokenChartOptions): void {
  const { dailyActivity, filteredTokens, filteredPrompts, palette, activeAgent, chartRange, onSelectDate } = opts;
  const tokenMap = new Map<string, number>();
  const promptMap = new Map<string, number>();

  if (activeAgent !== "ALL") {
    filteredTokens.forEach((v, k) => tokenMap.set(k, v));
    filteredPrompts.forEach((v, k) => promptMap.set(k, v));
  } else {
    for (const row of dailyActivity) {
      tokenMap.set(row.date, row.tokens);
      promptMap.set(row.date, row.prompts);
    }
  }

  const activeDates = Array.from(tokenMap.entries())
    .filter(([, v]) => v > 0)
    .map(([d]) => d)
    .sort();
  const fallbackDates = Array.from(tokenMap.keys()).sort();
  const anchorDate =
    activeDates[activeDates.length - 1] ||
    fallbackDates[fallbackDates.length - 1] ||
    new Date().toISOString().slice(0, 10);

  const range = chartRange === 30 ? 30 : 7;
  const days: { date: string; tokens: number; prompts: number }[] = [];
  for (let i = range - 1; i >= 0; i--) {
    const date = shiftIsoDate(anchorDate, -i);
    days.push({
      date,
      tokens: tokenMap.get(date) || 0,
      prompts: promptMap.get(date) || 0
    });
  }

  let prevTotal = 0;
  for (let i = range * 2 - 1; i >= range; i--) {
    const date = shiftIsoDate(anchorDate, -i);
    prevTotal += tokenMap.get(date) || 0;
  }

  const totalTokens = days.reduce((sum, d) => sum + d.tokens, 0);
  const avgTokens = totalTokens / range;
  const peakDay = days.reduce((best, d) => (d.tokens > best.tokens ? d : best), days[0]);
  const deltaPct = prevTotal > 0 ? ((totalTokens - prevTotal) / prevTotal) * 100 : null;

  const wrap = container.createDiv("aic-chart-wrap");

  if (totalTokens === 0 && activeDates.length === 0) {
    wrap.createDiv({ cls: "aic-chart-empty", text: t("chart.noData") });
    return;
  }

  // Dönem özet şeridi
  const summary = wrap.createDiv("aic-chart-summary");
  summary.createSpan({
    cls: "aic-chart-period",
    text: `${days[0].date} — ${days[days.length - 1].date}`
  });

  const addStat = (label: string, value: string, extraCls?: string) => {
    const item = summary.createDiv("aic-chart-stat");
    item.createSpan({ cls: "aic-chart-stat-k", text: label });
    item.createSpan({ cls: `aic-chart-stat-v ${extraCls || ""}`.trim(), text: value });
  };

  addStat(t("chart.total"), formatTokenCount(totalTokens));
  addStat(t("chart.avg"), formatTokenCount(avgTokens));

  if (deltaPct !== null) {
    const arrow = deltaPct >= 0 ? "▲" : "▼";
    const sign = deltaPct >= 0 ? "+" : "";
    addStat(
      t("chart.change"),
      `${arrow} ${sign}${deltaPct.toFixed(1)}%`,
      deltaPct >= 0 ? "is-up" : "is-down"
    );
  } else {
    addStat(t("chart.change"), "—");
  }

  addStat(
    t("chart.peak"),
    peakDay && peakDay.tokens > 0 ? `${peakDay.date.slice(5)} (${formatTokenCount(peakDay.tokens)})` : "—"
  );

  // SVG grafik alanı
  const svgBox = wrap.createDiv("aic-chart-box");
  const tooltip = svgBox.createDiv("aic-chart-tooltip");
  tooltip.style.display = "none";

  const W = 820;
  const H = 152;
  const padL = 52;
  const padR = 14;
  const padT = 14;
  const padB = 24;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const maxVal = Math.max(1, ...days.map((d) => d.tokens));

  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("class", "aic-chart-svg");

  const accent = palette[3] || "#26a641";
  const accentBright = palette[4] || "#39d353";

  // Alan dolgusu için gradient
  const defs = document.createElementNS(NS, "defs");
  const grad = document.createElementNS(NS, "linearGradient");
  const gradId = `aic-grad-${Math.random().toString(36).slice(2, 8)}`;
  grad.setAttribute("id", gradId);
  grad.setAttribute("x1", "0");
  grad.setAttribute("y1", "0");
  grad.setAttribute("x2", "0");
  grad.setAttribute("y2", "1");
  const stop1 = document.createElementNS(NS, "stop");
  stop1.setAttribute("offset", "0%");
  stop1.setAttribute("stop-color", accentBright);
  stop1.setAttribute("stop-opacity", "0.24");
  const stop2 = document.createElementNS(NS, "stop");
  stop2.setAttribute("offset", "100%");
  stop2.setAttribute("stop-color", accentBright);
  stop2.setAttribute("stop-opacity", "0.01");
  grad.appendChild(stop1);
  grad.appendChild(stop2);
  defs.appendChild(grad);
  svg.appendChild(defs);

  // Yatay kılavuz çizgileri ve Y ekseni değerleri
  [0, 0.5, 1].forEach((ratio) => {
    const y = padT + plotH * (1 - ratio);
    const line = document.createElementNS(NS, "line");
    line.setAttribute("x1", String(padL));
    line.setAttribute("x2", String(W - padR));
    line.setAttribute("y1", y.toFixed(1));
    line.setAttribute("y2", y.toFixed(1));
    line.setAttribute("class", ratio === 0 ? "aic-chart-axis" : "aic-chart-grid");
    svg.appendChild(line);

    const lbl = document.createElementNS(NS, "text");
    lbl.setAttribute("x", String(padL - 8));
    lbl.setAttribute("y", (y + 3).toFixed(1));
    lbl.setAttribute("text-anchor", "end");
    lbl.setAttribute("class", "aic-chart-ylabel");
    lbl.textContent = ratio === 0 ? "0" : formatTokenCount(maxVal * ratio);
    svg.appendChild(lbl);
  });

  const stepX = plotW / days.length;
  const barW = Math.max(4, Math.min(42, stepX * 0.58));
  const points: { x: number; y: number }[] = [];

  days.forEach((d, idx) => {
    const cx = padL + stepX * idx + stepX / 2;
    const barH = d.tokens > 0 ? Math.max(3, (d.tokens / maxVal) * plotH) : 0;
    const y = padT + plotH - barH;
    points.push({ x: cx, y });

    // Sütun
    const bar = document.createElementNS(NS, "rect");
    bar.setAttribute("x", (cx - barW / 2).toFixed(1));
    bar.setAttribute("y", (d.tokens > 0 ? y : padT + plotH - 2).toFixed(1));
    bar.setAttribute("width", barW.toFixed(1));
    bar.setAttribute("height", (d.tokens > 0 ? barH : 2).toFixed(1));
    bar.setAttribute("rx", "3");
    bar.setAttribute(
      "fill",
      d.tokens === 0 ? "var(--aic-line)" : d === peakDay ? accentBright : accent
    );
    bar.setAttribute("fill-opacity", d.tokens === 0 ? "0.7" : "0.78");
    bar.setAttribute("class", "aic-chart-bar");
    svg.appendChild(bar);
  });

  // Trend alanı ve çizgisi
  if (points.length > 1) {
    const areaD =
      `M ${points[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} ` +
      points.map((p) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ") +
      ` L ${points[points.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;
    const areaPath = document.createElementNS(NS, "path");
    areaPath.setAttribute("d", areaD);
    areaPath.setAttribute("fill", `url(#${gradId})`);
    areaPath.setAttribute("pointer-events", "none");
    svg.appendChild(areaPath);

    const line = document.createElementNS(NS, "polyline");
    line.setAttribute(
      "points",
      points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")
    );
    line.setAttribute("fill", "none");
    line.setAttribute("stroke", accentBright);
    line.setAttribute("stroke-width", "1.75");
    line.setAttribute("stroke-linejoin", "round");
    line.setAttribute("stroke-linecap", "round");
    line.setAttribute("pointer-events", "none");
    svg.appendChild(line);
  }

  // Etkileşimli noktalar, X ekseni etiketleri ve tıklama/hover alanları
  const labelEvery = range === 7 ? 1 : 5;
  days.forEach((d, idx) => {
    const pt = points[idx];
    if (d.tokens > 0) {
      const dot = document.createElementNS(NS, "circle");
      dot.setAttribute("cx", pt.x.toFixed(1));
      dot.setAttribute("cy", pt.y.toFixed(1));
      dot.setAttribute("r", range === 7 ? "3.2" : "2.4");
      dot.setAttribute("fill", accentBright);
      dot.setAttribute("stroke", "var(--aic-bg)");
      dot.setAttribute("stroke-width", "1.2");
      dot.setAttribute("pointer-events", "none");
      svg.appendChild(dot);
    }

    if (idx % labelEvery === 0 || idx === days.length - 1) {
      const xl = document.createElementNS(NS, "text");
      xl.setAttribute("x", pt.x.toFixed(1));
      xl.setAttribute("y", String(H - 6));
      xl.setAttribute("text-anchor", "middle");
      xl.setAttribute("class", "aic-chart-xlabel");
      xl.textContent = d.date.slice(5);
      svg.appendChild(xl);
    }

    const hit = document.createElementNS(NS, "rect");
    hit.setAttribute("x", (padL + stepX * idx).toFixed(1));
    hit.setAttribute("y", String(padT));
    hit.setAttribute("width", stepX.toFixed(1));
    hit.setAttribute("height", String(plotH));
    hit.setAttribute("fill", "transparent");
    hit.setAttribute("class", "aic-chart-hit");

    hit.addEventListener("mouseenter", () => {
      const prevDate = shiftIsoDate(d.date, -1);
      const prevVal = idx > 0 ? days[idx - 1].tokens : tokenMap.get(prevDate) || 0;
      tooltip.empty();
      tooltip.createDiv({ cls: "aic-tt-date", text: readableDate(d.date) });
      tooltip.createDiv({
        cls: "aic-tt-val",
        text: `${formatTokenCount(d.tokens)} token · ${d.prompts} prompt`
      });
      if (prevVal > 0) {
        const pct = ((d.tokens - prevVal) / prevVal) * 100;
        const arrow = pct >= 0 ? "▲" : "▼";
        const sign = pct >= 0 ? "+" : "";
        const diffEl = tooltip.createDiv({
          cls: `aic-tt-diff ${pct >= 0 ? "is-up" : "is-down"}`
        });
        diffEl.setText(`${arrow} ${sign}${pct.toFixed(1)}% (${t("chart.tooltip.dayChange")})`);
      }
      tooltip.style.display = "block";
      const pctX = (pt.x / W) * 100;
      tooltip.style.left = `${Math.min(82, Math.max(18, pctX))}%`;
    });

    hit.addEventListener("mouseleave", () => {
      tooltip.style.display = "none";
    });

    hit.addEventListener("click", () => onSelectDate(d.date));

    svg.appendChild(hit);
  });

  svgBox.appendChild(svg);
}
