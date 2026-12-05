import { MarkdownView } from "obsidian";
import type { PluginHost } from "./types";
import { SVG_ICONS } from "./icons";
import { toggleSelectionHighlight } from "./editor_helpers";
import { t } from "./i18n";

/** Manages the floating shortcut pill toolbar rendered above editor text selections. */
export class SelectionPillController {
  private host: PluginHost;
  private pillEl: HTMLElement | null = null;
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private listenersRegistered = false;

  constructor(host: PluginHost) {
    this.host = host;
  }

  create(): void {
    if (this.pillEl) return;

    const pill = document.createElement("div");
    pill.className = "obsidian-ai-floating-pill";
    pill.setAttribute("aria-label", t("pill.aria"));

    pill.innerHTML = `
      <button type="button" class="obsidian-ai-pill-btn obsidian-ai-pill-highlight" title="${t("pill.highlight.title")}">
        <span class="obsidian-ai-pill-icon" style="color: #eab308;">${SVG_ICONS.pen}</span>
        <span class="obsidian-ai-pill-text">${t("pill.highlight.text")}</span>
        <kbd class="obsidian-ai-pill-kbd">Ctrl+H</kbd>
      </button>
      <div class="obsidian-ai-pill-divider"></div>
      <button type="button" class="obsidian-ai-pill-btn obsidian-ai-pill-quote" title="${t("pill.quote.title")}">
        <span class="obsidian-ai-pill-icon">${SVG_ICONS.quote}</span>
        <span class="obsidian-ai-pill-text">${t("pill.quote.text")}</span>
        <kbd class="obsidian-ai-pill-kbd">Ctrl+L</kbd>
      </button>
      <div class="obsidian-ai-pill-divider"></div>
      <button type="button" class="obsidian-ai-pill-btn obsidian-ai-pill-ask" title="${t("pill.ask.title")}">
        <span class="obsidian-ai-pill-icon">${SVG_ICONS.sparkleGold}</span>
        <span class="obsidian-ai-pill-text">AI</span>
        <kbd class="obsidian-ai-pill-kbd">Ctrl+J</kbd>
      </button>
    `;

    this.host.registerDomEvent(pill, "mousedown", (evt: MouseEvent) => {
      evt.preventDefault();
      evt.stopPropagation();
    });

    const highlightBtn = pill.querySelector(".obsidian-ai-pill-highlight");
    if (highlightBtn) {
      this.host.registerDomEvent(highlightBtn as HTMLElement, "click", (evt: MouseEvent) => {
        evt.preventDefault();
        evt.stopPropagation();
        this.hide();
        const activeView = this.host.app.workspace.getActiveViewOfType(MarkdownView);
        const editor = activeView ? activeView.editor : null;
        if (editor && activeView) {
          toggleSelectionHighlight(this.host.app, editor, activeView);
        }
      });
    }

    const quoteBtn = pill.querySelector(".obsidian-ai-pill-quote");
    if (quoteBtn) {
      this.host.registerDomEvent(quoteBtn as HTMLElement, "click", (evt: MouseEvent) => {
        evt.preventDefault();
        evt.stopPropagation();
        this.hide();
        const activeView = this.host.app.workspace.getActiveViewOfType(MarkdownView);
        const editor = activeView ? activeView.editor : null;
        if (editor && activeView) {
          this.host.quoteSelection(editor, activeView);
        }
      });
    }

    const askBtn = pill.querySelector(".obsidian-ai-pill-ask");
    if (askBtn) {
      this.host.registerDomEvent(askBtn as HTMLElement, "click", (evt: MouseEvent) => {
        evt.preventDefault();
        evt.stopPropagation();
        this.hide();
        const activeView = this.host.app.workspace.getActiveViewOfType(MarkdownView);
        const editor = activeView ? activeView.editor : null;
        this.host.openPopover(editor, activeView, { triggeredByPill: true });
      });
    }

    document.body.appendChild(pill);
    this.pillEl = pill;

    if (!this.listenersRegistered) {
      this.listenersRegistered = true;
      const onSelectionChange = () => {
        if (this.debounceTimer) clearTimeout(this.debounceTimer);
        this.debounceTimer = setTimeout(() => {
          this.update();
        }, 70);
      };

      this.host.registerDomEvent(document, "selectionchange", onSelectionChange);
      this.host.registerDomEvent(document, "mouseup", onSelectionChange);
      this.host.registerDomEvent(document, "keyup", (evt: KeyboardEvent) => {
        if (["Shift", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(evt.key)) {
          onSelectionChange();
        }
      });
      this.host.registerDomEvent(window, "scroll", () => this.hide(), true);
    }
  }

  update(): void {
    if (!this.host.settings.enableSelectionPill) {
      this.hide();
      return;
    }

    if (this.host.isPopoverOpen()) {
      this.hide();
      return;
    }

    const activeView = this.host.app.workspace.getActiveViewOfType(MarkdownView);
    if (!activeView || !activeView.editor) {
      this.hide();
      return;
    }

    const editor = activeView.editor;
    if (!editor.somethingSelected()) {
      this.hide();
      return;
    }

    const selectedText = editor.getSelection();
    if (!selectedText || !selectedText.trim()) {
      this.hide();
      return;
    }

    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
      this.hide();
      return;
    }

    const range = sel.getRangeAt(0);
    if (!activeView.containerEl.contains(range.commonAncestorContainer)) {
      this.hide();
      return;
    }

    const rect = range.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
      this.hide();
      return;
    }

    const pillWidth = 195;
    let top = rect.top - 36;
    let left = rect.left + rect.width / 2 - pillWidth / 2;

    if (top < 12) {
      top = rect.bottom + 8;
    }
    left = Math.max(12, Math.min(left, window.innerWidth - pillWidth - 14));

    if (this.pillEl) {
      this.pillEl.style.top = `${Math.round(top)}px`;
      this.pillEl.style.left = `${Math.round(left)}px`;
      this.pillEl.classList.add("is-visible");
    }
  }

  hide(): void {
    if (this.pillEl) {
      this.pillEl.classList.remove("is-visible");
    }
  }

  refreshLanguage(): void {
    if (!this.pillEl) return;
    this.hide();
    if (this.pillEl.parentNode) {
      this.pillEl.parentNode.removeChild(this.pillEl);
    }
    this.pillEl = null;
    if (this.host.settings.enableSelectionPill) {
      this.create();
    }
  }

  destroy(): void {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    if (this.pillEl && this.pillEl.parentNode) {
      this.pillEl.parentNode.removeChild(this.pillEl);
      this.pillEl = null;
    }
  }
}
