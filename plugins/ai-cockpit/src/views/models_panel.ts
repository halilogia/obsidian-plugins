import { formatTokenCount } from "../parsers";
import { t } from "../i18n";
import type { PrismStats } from "../types";

export function renderModelsPanel(container: HTMLElement, stats: PrismStats, scanning: boolean): void {
  const wrap = container.createDiv("aic-models-wrap");

  if (!stats.models.length) {
    wrap.createDiv({
      cls: "aic-empty",
      text: scanning ? t("prism.kpi.scanning") : t("prism.models.empty")
    });
    return;
  }

  const grandTotal = stats.models.reduce((acc, m) => acc + m.total, 0) || 1;
  const table = wrap.createDiv("aic-models-table");

  const head = table.createDiv("aic-models-row aic-models-head");
  head.createSpan({ cls: "aic-m-col-name", text: t("prism.models.col.model") });
  head.createSpan({ cls: "aic-m-col-num", text: t("prism.models.col.calls") });
  head.createSpan({ cls: "aic-m-col-num", text: t("prism.models.col.input") });
  head.createSpan({ cls: "aic-m-col-num", text: t("prism.models.col.output") });
  head.createSpan({ cls: "aic-m-col-num", text: t("prism.models.col.cache") });
  head.createSpan({ cls: "aic-m-col-num", text: t("prism.models.col.total") });
  head.createSpan({ cls: "aic-m-col-share", text: t("prism.models.col.share") });

  for (const m of stats.models) {
    const sharePct = (m.total / grandTotal) * 100;
    const row = table.createDiv("aic-models-row");

    const nameCell = row.createDiv("aic-m-col-name");
    nameCell.createSpan({ cls: "aic-m-name", text: m.displayName });
    nameCell.createSpan({ cls: "aic-m-badge", text: m.provider });

    row.createSpan({ cls: "aic-m-col-num", text: m.calls.toLocaleString() });
    row.createSpan({ cls: "aic-m-col-num", text: formatTokenCount(m.input) });
    row.createSpan({ cls: "aic-m-col-num", text: formatTokenCount(m.output) });
    row.createSpan({ cls: "aic-m-col-num", text: formatTokenCount(m.cache) });
    row.createSpan({ cls: "aic-m-col-num aic-m-total", text: formatTokenCount(m.total) });

    const shareCell = row.createDiv("aic-m-col-share");
    const barBg = shareCell.createDiv("aic-m-bar-bg");
    const barFill = barBg.createDiv("aic-m-bar-fill");
    barFill.style.width = `${Math.max(2, Math.min(100, sharePct)).toFixed(1)}%`;
    shareCell.createSpan({ cls: "aic-m-pct", text: `${sharePct.toFixed(1)}%` });
  }
}
