// Time range, project, and tag filter bar controller
import { t } from "./i18n";
import { DevLogEntry } from "./types";
import { escapeHtml } from "./format_utils";
import { isWithinTimeRange } from "./entry_filters";

export interface FilterBarState {
  timeRange: string;
  project: string;
  tag: string;
}

export interface FilterBarCallbacks {
  onTimeRangeChange: (timeRange: string) => void;
  onProjectChange: (project: string) => void;
  onTagChange: (tag: string) => void;
}

export class FilterBar {
  private contentEl: HTMLElement;
  private callbacks: FilterBarCallbacks;

  constructor(contentEl: HTMLElement, callbacks: FilterBarCallbacks) {
    this.contentEl = contentEl;
    this.callbacks = callbacks;
  }

  initToggleListener(): void {
    const tagToggleBtn = this.contentEl.querySelector("#devlogTagToggleBtn");
    const tagContainer = this.contentEl.querySelector<HTMLElement>("#devlogTagFilters");
    if (tagToggleBtn && tagContainer) {
      tagToggleBtn.addEventListener("click", () => {
        const isHidden = tagContainer.hidden;
        tagContainer.hidden = !isHidden;
        tagToggleBtn.setAttribute("aria-expanded", String(!isHidden));
        tagToggleBtn.classList.toggle("active", !isHidden);
      });
    }
  }

  renderTimeFilters(allEntries: DevLogEntry[], currentTimeRange: string): void {
    const container = this.contentEl.querySelector("#devlogTimeFilters");
    if (!container) return;

    const ranges = [
      { id: "week", label: t("filters.range.week") },
      { id: "month", label: t("filters.range.month") },
      { id: "year", label: t("filters.range.year") },
      { id: "all", label: t("common.all") }
    ];

    container.innerHTML = `<span class="filter-group-label">${escapeHtml(t("view.filters.timeLabel"))}</span>`;

    ranges.forEach((r) => {
      const count = allEntries.filter((e) => isWithinTimeRange(e.meta.occurredOn, r.id)).length;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `time-pill ${r.id === currentTimeRange ? "active" : ""}`;
      btn.dataset.range = r.id;
      btn.innerHTML = `${escapeHtml(r.label)} <span class="pill-count">${count}</span>`;
      btn.addEventListener("click", () => {
        this.updateActiveTimePill(r.id);
        this.callbacks.onTimeRangeChange(r.id);
      });
      container.appendChild(btn);
    });
  }

  updateActiveTimePill(currentTimeRange: string): void {
    const pills = this.contentEl.querySelectorAll<HTMLElement>("#devlogTimeFilters .time-pill");
    pills.forEach((p) => {
      p.classList.toggle("active", p.dataset.range === currentTimeRange);
    });
  }

  renderProjectAndTagFilters(allEntries: DevLogEntry[], state: FilterBarState): string {
    const projContainer = this.contentEl.querySelector("#devlogProjectFilters");
    if (!projContainer) return state.project;

    const timeScopedEntries = allEntries.filter((e) => isWithinTimeRange(e.meta.occurredOn, state.timeRange));
    const counts: Record<string, number> = { all: timeScopedEntries.length };

    timeScopedEntries.forEach((e) => {
      const p = e.meta.project;
      counts[p] = (counts[p] || 0) + 1;
    });

    const projects = Object.keys(counts).filter((p) => p !== "all").sort();
    const ordered = ["all", ...projects];

    let activeProject = state.project;
    if (activeProject !== "all" && !counts[activeProject]) {
      activeProject = "all";
    }

    projContainer.innerHTML = "";
    ordered.forEach((p) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `pill ${p === activeProject ? "active" : ""}`;
      btn.dataset.project = p;
      const label = p === "all" ? t("common.all") : p;
      btn.innerHTML = `${escapeHtml(label)} <span class="pill-count">${counts[p] || 0}</span>`;
      btn.addEventListener("click", () => {
        this.updateActiveProjectPill(p);
        this.callbacks.onProjectChange(p);
      });
      projContainer.appendChild(btn);
    });

    this.renderTagFilters(allEntries, state.timeRange, state.tag);
    return activeProject;
  }

  renderTagFilters(allEntries: DevLogEntry[], currentTimeRange: string, currentTag: string): void {
    const container = this.contentEl.querySelector("#devlogTagFilters");
    const toggleBtn = this.contentEl.querySelector<HTMLElement>("#devlogTagToggleBtn");
    const countBadge = this.contentEl.querySelector("#devlogTagCountBadge");
    if (!container) return;

    const timeScopedEntries = allEntries.filter((e) => isWithinTimeRange(e.meta.occurredOn, currentTimeRange));
    const tagCounts: Record<string, number> = {};
    timeScopedEntries.forEach((e) => {
      (e.meta.tags || []).forEach((tagItem) => {
        tagCounts[tagItem] = (tagCounts[tagItem] || 0) + 1;
      });
    });

    const tags = Object.keys(tagCounts).sort();
    if (countBadge) countBadge.textContent = String(tags.length);

    container.innerHTML = "";
    if (tags.length === 0) {
      if (toggleBtn) toggleBtn.hidden = true;
      return;
    }
    if (toggleBtn) toggleBtn.hidden = false;

    tags.forEach((tag) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `tag-pill ${currentTag === tag ? "active" : ""}`;
      btn.innerHTML = `#${escapeHtml(tag)} <span class="pill-count">${tagCounts[tag]}</span>`;
      btn.addEventListener("click", () => {
        const nextTag = currentTag === tag ? "all" : tag;
        container.querySelectorAll(".tag-pill").forEach((b) => b.classList.remove("active"));
        if (nextTag === tag) btn.classList.add("active");
        this.callbacks.onTagChange(nextTag);
      });
      container.appendChild(btn);
    });
  }

  updateActiveProjectPill(currentProject: string): void {
    const pills = this.contentEl.querySelectorAll<HTMLElement>("#devlogProjectFilters .pill");
    pills.forEach((p) => {
      p.classList.toggle("active", p.dataset.project === currentProject);
    });
  }
}
