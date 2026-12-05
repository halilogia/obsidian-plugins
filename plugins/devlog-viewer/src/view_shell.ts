// Static HTML shell builder for DevLogView
import { t } from "./i18n";
import { SVG_ICONS } from "./icons";
import { escapeHtml } from "./format_utils";

export function buildViewShellHtml(): string {
  return `
    <div class="container">
      <header class="header">
        <div class="header-top">
          <div class="logo">
            <span class="logo-mark">DevLog</span>
            <button id="devlogToCockpitBtn" class="switch-view-btn" type="button" title="${escapeHtml(t("view.header.toCockpitTitle"))}">
              ${SVG_ICONS.cockpit}
              <span>${escapeHtml(t("view.header.toCockpit"))}</span>
            </button>
          </div>
          <div class="header-actions">
            <button id="devlogReloadBtn" class="reload-btn" type="button" title="${escapeHtml(t("view.header.reloadTitle"))}">
              ${SVG_ICONS.refresh}
              <span style="margin-left:4px;">${escapeHtml(t("common.refresh"))}</span>
            </button>
            <button id="devlogThemeToggle" class="theme-toggle" type="button" aria-label="${escapeHtml(t("view.header.themeToggleAria"))}" title="${escapeHtml(t("view.header.themeToLight"))}">
              ${SVG_ICONS.sun}
            </button>
          </div>
        </div>

        <div class="search-trigger-bar" id="devlogSearchTrigger" role="button" tabindex="0" title="${escapeHtml(t("view.search.openTitle"))}">
          <span class="search-trigger-icon">${SVG_ICONS.search}</span>
          <span class="search-trigger-placeholder" id="devlogSearchPlaceholder">${escapeHtml(t("view.search.placeholder"))}</span>
          <span class="search-trigger-shortcuts">
            <kbd class="kbd-pill">/</kbd>
            <span class="kbd-separator">${escapeHtml(t("common.or"))}</span>
            <kbd class="kbd-pill">Ctrl K</kbd>
          </span>
        </div>

        <nav class="filter-nav" aria-label="${escapeHtml(t("view.filters.navAria"))}">
          <div class="time-range-bar" id="devlogTimeFilters" role="group" aria-label="${escapeHtml(t("view.filters.timeAria"))}"></div>
          <div class="project-filter-row">
            <span class="filter-group-label">${escapeHtml(t("view.filters.projectLabel"))}</span>
            <div class="filter-pills" id="devlogProjectFilters">
              <button class="pill active" data-project="all" type="button">${escapeHtml(t("common.all"))}</button>
            </div>
          </div>
          <div class="tag-row-header">
            <button id="devlogTagToggleBtn" class="tag-toggle-btn" type="button" aria-expanded="false" title="${escapeHtml(t("view.filters.tagsToggleTitle"))}">
              <span class="tag-toggle-label">${escapeHtml(t("view.filters.tagsLabel"))}</span>
              <span class="tag-toggle-count" id="devlogTagCountBadge">0</span>
            </button>
          </div>
          <div class="tag-pills" id="devlogTagFilters" hidden></div>
        </nav>
      </header>

      <main class="timeline" id="devlogTimeline">
        <div class="loading-state">${escapeHtml(t("view.loading"))}</div>
      </main>

      <nav class="metro-rail" id="devlogMetroRail" aria-label="${escapeHtml(t("view.metro.aria"))}" hidden></nav>

      <footer class="footer">
        <div class="footer-inner">
          <span id="devlogEntryCount">${escapeHtml(t("view.footer.count", { count: 0 }))}</span>
        </div>
      </footer>
    </div>

    <!-- Lightbox Modal -->
    <div id="devlogImageModal" class="image-modal" aria-hidden="true">
      <div class="image-modal-backdrop" id="devlogImageModalBackdrop"></div>
      <div class="image-modal-content">
        <button class="modal-close" id="devlogImageModalClose" aria-label="${escapeHtml(t("common.close"))}">&times;</button>
        <img id="devlogModalImg" src="" alt="${escapeHtml(t("view.image.alt"))}">
        <div class="modal-caption" id="devlogModalCaption"></div>
      </div>
    </div>

    <!-- Search Modal -->
    <div id="devlogSearchModal" class="search-modal" aria-hidden="true" role="dialog" aria-modal="true" aria-label="${escapeHtml(t("view.search.dialogAria"))}">
      <div class="search-modal-backdrop" id="devlogSearchModalBackdrop"></div>
      <div class="search-modal-container">
        <div class="search-modal-box">
          <div class="search-modal-header">
            <span class="modal-search-icon">${SVG_ICONS.search}</span>
            <input type="search" id="devlogModalSearchInput" class="modal-search-input" placeholder="${escapeHtml(t("view.search.inputPlaceholder"))}" autocomplete="off" spellcheck="false">
            <button id="devlogSearchModalCloseBtn" class="search-modal-close" aria-label="${escapeHtml(t("view.search.closeAria"))}" type="button">
              <kbd class="kbd-pill">ESC</kbd>
            </button>
          </div>

          <div class="search-modal-status">
            <span id="devlogSearchResultCount" class="search-result-count">${escapeHtml(t("common.recordCount", { count: 0 }))}</span>
            <span class="search-hint-keys">
              <kbd>&uarr;</kbd><kbd>&darr;</kbd> ${escapeHtml(t("view.search.navigate"))} &nbsp;&bull;&nbsp; <kbd>&crarr;</kbd> ${escapeHtml(t("view.search.gotoCard"))} &nbsp;&bull;&nbsp; <kbd>ESC</kbd> ${escapeHtml(t("common.close"))}
            </span>
          </div>

          <div class="search-modal-results" id="devlogSearchResultsList" role="listbox"></div>

          <div class="search-modal-empty" id="devlogSearchModalEmpty" hidden>
            <p>${escapeHtml(t("view.search.empty"))}</p>
          </div>
        </div>
      </div>
    </div>
  `;
}
