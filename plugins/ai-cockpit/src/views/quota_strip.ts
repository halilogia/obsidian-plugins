import { setIcon } from "obsidian";
import { formatRelativeTime, formatResetCountdown, isWindowResetElapsed } from "../quota_service";
import { t } from "../i18n";
import type { ProviderQuota } from "../types";

export interface QuotaStripOptions {
  quotas: ProviderQuota[];
  loading: boolean;
  onRefresh: () => void;
  onForget?: (memoryKey: string) => void;
}

export function renderQuotaStrip(
  container: HTMLElement,
  { quotas, loading, onRefresh, onForget }: QuotaStripOptions
): void {
  container.empty();

  const head = container.createDiv("aic-quotas-head");
  head.createSpan({ cls: "aic-quotas-title", text: t("quotas.title") });
  const refBtn = head.createEl("button", {
    cls: "aic-icon-btn aic-quotas-refresh",
    attr: { title: t("quotas.refresh"), "aria-label": t("quotas.refresh") }
  });
  setIcon(refBtn, "refresh-cw");
  if (loading) refBtn.addClass("is-spinning");
  refBtn.addEventListener("click", onRefresh);

  if (!quotas.length) return;

  const grid = container.createDiv("aic-quotas-grid");
  for (const q of quotas) {
    const isInactiveMemory = Boolean(q.isMemory && q.isActive === false);
    const card = grid.createDiv(`aic-qcard aic-${q.id}${isInactiveMemory ? " is-memory" : ""}`);
    const top = card.createDiv("aic-qcard-head");
    const titleWrap = top.createDiv("aic-qcard-name-wrap");
    titleWrap.createSpan({ cls: "aic-dot" });
    titleWrap.createSpan({
      cls: "aic-qcard-name",
      text: q.name,
      attr: q.accountLabel ? { title: q.accountLabel } : undefined
    });
    const badges = top.createDiv("aic-qcard-badges");
    if (q.plan) {
      badges.createSpan({ cls: "aic-qcard-plan", text: q.plan });
    }
    if (isInactiveMemory) {
      badges.createSpan({ cls: "aic-qcard-plan is-cached", text: t("quotas.memory") });
      if (q.memoryKey && onForget) {
        const forgetBtn = badges.createEl("button", {
          cls: "aic-qcard-forget",
          text: "×",
          attr: { title: t("quotas.forget"), "aria-label": t("quotas.forget") }
        });
        forgetBtn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          onForget(q.memoryKey!);
        });
      }
    } else if (q.status === "cached") {
      badges.createSpan({
        cls: "aic-qcard-plan is-cached",
        text: t("quotas.cached"),
        attr: q.error ? { title: `${t("quotas.error")} (${q.error})` } : undefined
      });
    }
    if (q.accountLabel && !q.accountId?.startsWith("default-")) {
      card.createDiv({
        cls: "aic-qcard-acc",
        text: q.accountLabel,
        attr: { title: q.accountLabel }
      });
    }

    if (q.status === "missing") {
      card.createDiv({ cls: "aic-qcard-msg", text: t("quotas.missing") });
      continue;
    }
    if (q.status === "error" && !q.windows.length) {
      card.createDiv({ cls: "aic-qcard-msg is-err", text: `${t("quotas.error")} (${q.error || ""})` });
      continue;
    }

    const bars = card.createDiv("aic-qcard-bars");
    const isRemaining = q.mode === "remaining";
    for (const w of q.windows) {
      const elapsed = isWindowResetElapsed(w.resetsAt);
      const effectivePct = elapsed ? (isRemaining ? 100 : 0) : w.usedPercent;

      const row = bars.createDiv("aic-qrow");
      const meta = row.createDiv("aic-qrow-meta");
      meta.createSpan({ cls: "aic-qrow-lbl", text: w.label });
      const right = meta.createDiv("aic-qrow-right");
      if (w.resetsAt) {
        if (elapsed) {
          right.createSpan({ cls: "aic-qrow-reset is-reset", text: t("quotas.resetDone") });
        } else {
          const cd = formatResetCountdown(w.resetsAt);
          if (cd) right.createSpan({ cls: "aic-qrow-reset", text: cd });
        }
      }
      right.createSpan({ cls: "aic-qrow-pct", text: `%${effectivePct}` });

      const track = row.createDiv("aic-qtrack");
      const fill = track.createDiv("aic-qfill");
      fill.style.width = `${effectivePct}%`;
      if (isRemaining) {
        if (effectivePct <= 15) fill.addClass("is-crit");
        else if (effectivePct <= 40) fill.addClass("is-warn");
      } else {
        if (effectivePct >= 85) fill.addClass("is-crit");
        else if (effectivePct >= 60) fill.addClass("is-warn");
      }
    }

    if ((q.isMemory || q.status === "cached") && q.updatedAt) {
      const foot = card.createDiv("aic-qcard-foot");
      foot.createSpan({
        cls: "aic-qcard-updated",
        text: t("quotas.lastUpdated", { time: formatRelativeTime(q.updatedAt) }),
        attr: { title: new Date(q.updatedAt).toLocaleString() }
      });
      if (q.isActive && q.error) {
        foot.createSpan({ cls: "aic-qcard-err-tag", text: q.error });
      }
    }
  }
}
