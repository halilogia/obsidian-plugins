// Search modal controller (Ctrl+K / '/' quick search)
import { t } from "./i18n";
import { DevLogEntry } from "./types";
import { escapeHtml, highlightText } from "./format_utils";
import { filterEntries } from "./entry_filters";

export class SearchModal {
  private contentEl: HTMLElement;
  private getAllEntries: () => DevLogEntry[];
  private onSelectEntry: (entry: DevLogEntry) => void;
  private results: DevLogEntry[] = [];
  private selectedIndex: number = 0;

  constructor(
    contentEl: HTMLElement,
    getAllEntries: () => DevLogEntry[],
    onSelectEntry: (entry: DevLogEntry) => void
  ) {
    this.contentEl = contentEl;
    this.getAllEntries = getAllEntries;
    this.onSelectEntry = onSelectEntry;
  }

  init(): void {
    const backdrop = this.contentEl.querySelector("#devlogSearchModalBackdrop");
    const closeBtn = this.contentEl.querySelector("#devlogSearchModalCloseBtn");
    const input = this.contentEl.querySelector<HTMLInputElement>("#devlogModalSearchInput");

    if (backdrop) backdrop.addEventListener("click", () => this.close());
    if (closeBtn) closeBtn.addEventListener("click", () => this.close());
    if (input) {
      input.addEventListener("input", (e: any) => this.handleInput(e.target.value));
      input.addEventListener("keydown", (e: KeyboardEvent) => this.handleKeyNav(e));
    }
  }

  open(query: string = ""): void {
    const modal = this.contentEl.querySelector("#devlogSearchModal");
    const input = this.contentEl.querySelector<HTMLInputElement>("#devlogModalSearchInput");
    if (!modal || !input) return;

    modal.classList.add("active");
    modal.setAttribute("aria-hidden", "false");
    input.value = query;
    this.handleInput(input.value);

    setTimeout(() => {
      input.focus();
      input.select();
    }, 50);
  }

  close(): void {
    const modal = this.contentEl.querySelector("#devlogSearchModal");
    if (modal) {
      modal.classList.remove("active");
      modal.setAttribute("aria-hidden", "true");
    }
  }

  handleInput(q: string): void {
    const query = (q || "").trim().toLowerCase();
    const countBadge = this.contentEl.querySelector("#devlogSearchResultCount");
    const resultsList = this.contentEl.querySelector("#devlogSearchResultsList");
    const emptyState = this.contentEl.querySelector<HTMLElement>("#devlogSearchModalEmpty");

    this.results = filterEntries(this.getAllEntries(), { query });
    this.selectedIndex = 0;

    if (countBadge) countBadge.textContent = t("common.recordCount", { count: this.results.length });

    if (this.results.length === 0) {
      if (resultsList) resultsList.innerHTML = "";
      if (emptyState) emptyState.hidden = false;
      return;
    }

    if (emptyState) emptyState.hidden = true;
    if (resultsList) {
      resultsList.innerHTML = "";

      this.results.forEach((entry, idx) => {
        const m = entry.meta;
        const g = m.git || { added: 0, deleted: 0 };
        const item = document.createElement("div");
        item.className = `search-result-item ${idx === 0 ? "selected" : ""}`;
        item.dataset.index = String(idx);

        const learnBadge = m.isLearn
          ? `<span class="badge-learn" style="font-size:10px;padding:1px 5px;">🧠 ${escapeHtml(t("card.learned"))}</span>`
          : "";
        item.innerHTML = `
          <div class="search-result-top">
            <span class="search-result-proj">${escapeHtml(m.project)}</span>
            ${learnBadge}
            <span class="search-result-day">${escapeHtml(t("view.search.dayEntry", { day: m.dayNumber, entry: m.entryNumber }))}</span>
            <span class="search-result-diff">
              <span class="search-result-add">+${g.added || 0}</span>
              <span class="search-result-del">-${g.deleted || 0}</span>
            </span>
            <span class="search-result-date">${m.occurredOn}</span>
          </div>
          <div class="search-result-title">${highlightText(m.headline, query)}</div>
          <div class="search-result-snippet">${highlightText(m.summary || "", query)}</div>
        `;

        item.addEventListener("click", () => {
          this.close();
          this.onSelectEntry(entry);
        });
        resultsList.appendChild(item);
      });
    }
  }

  handleKeyNav(e: KeyboardEvent): void {
    const items = this.contentEl.querySelectorAll("#devlogSearchResultsList .search-result-item");
    if (items.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      this.selectedIndex = (this.selectedIndex + 1) % items.length;
      this.updateSelectedItem(items);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      this.selectedIndex = (this.selectedIndex - 1 + items.length) % items.length;
      this.updateSelectedItem(items);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (this.results[this.selectedIndex]) {
        const chosen = this.results[this.selectedIndex];
        this.close();
        this.onSelectEntry(chosen);
      }
    }
  }

  private updateSelectedItem(items: NodeListOf<Element>): void {
    items.forEach((it, idx) => {
      it.classList.toggle("selected", idx === this.selectedIndex);
      if (idx === this.selectedIndex) {
        it.scrollIntoView({ block: "nearest" });
      }
    });
  }
}
