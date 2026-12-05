// Synchronized metro rail navigation component
import { t } from "./i18n";
import { DevLogEntry } from "./types";
import { escapeHtml } from "./format_utils";

export function highlightCard(card: HTMLElement): void {
  card.scrollIntoView({ behavior: "smooth", block: "center" });
  card.classList.remove("metro-highlight");
  void card.offsetWidth;
  card.classList.add("metro-highlight");
  setTimeout(() => card.classList.remove("metro-highlight"), 1300);
}

export class MetroRail {
  private contentEl: HTMLElement;
  private activeEntries: DevLogEntry[] = [];

  constructor(contentEl: HTMLElement) {
    this.contentEl = contentEl;
  }

  reset(): void {
    this.activeEntries = [];
    const rail = this.contentEl.querySelector<HTMLElement>("#devlogMetroRail");
    if (rail) {
      rail.innerHTML = "";
      rail.hidden = true;
    }
  }

  appendStop(entry: DevLogEntry, idx: number): void {
    const rail = this.contentEl.querySelector<HTMLElement>("#devlogMetroRail");
    if (!rail) return;
    rail.appendChild(this.createMetroStop(entry, idx));
  }

  setVisibleEntries(entries: DevLogEntry[], loadedCount: number): void {
    this.activeEntries = entries;
    const rail = this.contentEl.querySelector<HTMLElement>("#devlogMetroRail");
    if (rail) {
      rail.hidden = loadedCount < 2;
    }
    this.updateActiveStop();
  }

  createMetroStop(entry: DevLogEntry, idx: number): HTMLElement {
    const stop = document.createElement("button");
    stop.type = "button";
    stop.className = "metro-stop" + (idx === 0 ? " active" : "");
    stop.dataset.id = entry.meta.id;
    stop.setAttribute("aria-label", t("view.metro.stopAria", {
      project: entry.meta.project,
      day: entry.meta.dayNumber,
      headline: entry.meta.headline
    }));

    const mark = document.createElement("span");
    mark.className = "metro-stop-mark";
    stop.appendChild(mark);

    const tip = document.createElement("span");
    tip.className = "metro-tip";
    const badgeText = entry.meta.isLearn ? `🧠 ${entry.meta.project}` : entry.meta.project;
    tip.innerHTML = `
      <span class="metro-tip-badge">${escapeHtml(badgeText)}</span>
      <span class="metro-tip-day">${escapeHtml(t("view.metro.dayShort", { day: entry.meta.dayNumber, entry: entry.meta.entryNumber }))}</span>
      <span class="metro-tip-title">${escapeHtml(entry.meta.headline)}</span>
    `;
    stop.appendChild(tip);

    stop.addEventListener("click", (e) => {
      e.stopPropagation();
      const card = this.contentEl.querySelector<HTMLElement>(`#${entry.meta.id}`);
      if (!card) return;
      highlightCard(card);

      const rail = this.contentEl.querySelector("#devlogMetroRail");
      if (rail) {
        rail.querySelectorAll(".metro-stop").forEach((b) => b.classList.remove("active"));
      }
      stop.classList.add("active");
    });

    return stop;
  }

  updateActiveStop(): void {
    const rail = this.contentEl.querySelector<HTMLElement>("#devlogMetroRail");
    if (!rail || rail.hidden || this.activeEntries.length === 0) return;

    const containerTop = this.contentEl.scrollTop;
    const containerHeight = this.contentEl.clientHeight;
    const viewCenter = containerTop + containerHeight / 2;

    let bestId: string | null = null;
    let minDiff = Infinity;

    this.activeEntries.forEach((entry) => {
      const card = this.contentEl.querySelector<HTMLElement>(`#${entry.meta.id}`);
      if (card) {
        const top = card.offsetTop;
        const diff = Math.abs(top - viewCenter);
        if (diff < minDiff) {
          minDiff = diff;
          bestId = entry.meta.id;
        }
      }
    });

    if (bestId) {
      rail.querySelectorAll<HTMLElement>(".metro-stop").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.id === bestId);
      });
    }
  }
}
