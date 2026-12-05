// Timeline rendering, progressive infinite scroll, and empty-state controller
import { t } from "./i18n";
import { DevLogEntry, FilterState } from "./types";
import { escapeHtml } from "./format_utils";
import { filterEntries } from "./entry_filters";
import { createCardElement, CardCallbacks } from "./card_renderer";
import { MetroRail, highlightCard } from "./metro_rail";

export interface TimelineCallbacks extends CardCallbacks {
  onResetFilters: () => void;
}

export class TimelineController {
  private contentEl: HTMLElement;
  private metroRail: MetroRail;
  private callbacks: TimelineCallbacks;
  private scrollObserver: IntersectionObserver | null = null;
  private sentinelEl: HTMLElement | null = null;

  filteredEntries: DevLogEntry[] = [];
  loadedCount: number = 0;
  readonly pageSize: number = 15;

  constructor(contentEl: HTMLElement, metroRail: MetroRail, callbacks: TimelineCallbacks) {
    this.contentEl = contentEl;
    this.metroRail = metroRail;
    this.callbacks = callbacks;
  }

  disconnect(): void {
    if (this.scrollObserver) {
      this.scrollObserver.disconnect();
      this.scrollObserver = null;
    }
  }

  render(allEntries: DevLogEntry[], filterState: FilterState): void {
    const container = this.contentEl.querySelector("#devlogTimeline");
    if (!container) return;

    const filtered = filterEntries(allEntries, filterState);
    this.filteredEntries = filtered;
    this.loadedCount = 0;

    const countEl = this.contentEl.querySelector("#devlogEntryCount");
    if (countEl) {
      if (filtered.length === allEntries.length) {
        countEl.textContent = t("view.footer.count", { count: allEntries.length });
      } else {
        countEl.textContent = `${filtered.length} / ${t("view.footer.count", { count: allEntries.length })}`;
      }
    }

    this.metroRail.reset();
    this.disconnect();

    if (allEntries.length === 0) {
      container.innerHTML = `
        <div class="devlog-empty-state" style="padding: 60px 20px; text-align: center;">
          <p style="font-size: 16px; font-weight: 600; color: var(--text-main); margin-bottom: 8px;">${escapeHtml(t("view.empty.noneTitle"))}</p>
          <p style="font-size: 13px; color: var(--text-dim); max-width: 480px; margin: 0 auto; line-height: 1.6;">
            ${escapeHtml(t("view.empty.noneDesc"))}
          </p>
        </div>
      `;
      return;
    }

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="devlog-empty-state" style="padding: 40px 20px; text-align: center;">
          <p style="color: var(--text-muted); margin-bottom: 12px;">${escapeHtml(t("view.empty.filteredDesc"))}</p>
          <button id="devlogResetFiltersBtn" class="pill" type="button" style="margin: 0 auto;">${escapeHtml(t("view.empty.resetFilters"))}</button>
        </div>
      `;
      const resetBtn = container.querySelector("#devlogResetFiltersBtn");
      if (resetBtn) {
        resetBtn.addEventListener("click", () => this.callbacks.onResetFilters());
      }
      return;
    }

    container.innerHTML = "";
    this.sentinelEl = document.createElement("div");
    this.sentinelEl.className = "devlog-sentinel";
    this.sentinelEl.style.height = "24px";
    this.sentinelEl.style.width = "100%";
    container.appendChild(this.sentinelEl);

    this.loadMore();

    if (this.loadedCount < this.filteredEntries.length) {
      this.scrollObserver = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          this.loadMore();
        }
      }, { root: this.contentEl, rootMargin: "600px" });
      this.scrollObserver.observe(this.sentinelEl);
    }
  }

  loadMore(): void {
    if (!this.filteredEntries || this.loadedCount >= this.filteredEntries.length) return;
    const container = this.contentEl.querySelector("#devlogTimeline");
    if (!container) return;

    const nextBatch = this.filteredEntries.slice(this.loadedCount, this.loadedCount + this.pageSize);
    for (let i = 0; i < nextBatch.length; i++) {
      const entry = nextBatch[i];
      const card = createCardElement(entry, this.callbacks);
      if (this.sentinelEl && this.sentinelEl.parentNode === container) {
        container.insertBefore(card, this.sentinelEl);
      } else {
        container.appendChild(card);
      }
      this.metroRail.appendStop(entry, this.loadedCount + i);
    }

    this.loadedCount += nextBatch.length;
    this.metroRail.setVisibleEntries(this.filteredEntries.slice(0, this.loadedCount), this.loadedCount);

    if (this.loadedCount >= this.filteredEntries.length) {
      this.disconnect();
      if (this.sentinelEl && this.sentinelEl.parentNode) {
        this.sentinelEl.remove();
      }
    }
  }

  scrollToEntry(entryId: string): void {
    let card = this.contentEl.querySelector<HTMLElement>(`#${entryId}`);
    while (!card && this.loadedCount < this.filteredEntries.length) {
      this.loadMore();
      card = this.contentEl.querySelector<HTMLElement>(`#${entryId}`);
    }
    if (card) {
      highlightCard(card);
    }
  }
}
