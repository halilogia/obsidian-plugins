import { MarkdownView } from "obsidian";
import type { PluginHost } from "./types";

/** Manages keyboard shortcuts and inline editor triggers (Ctrl+L quote, empty-line Space, `/ai`). */
export class TriggerManager {
  private host: PluginHost;
  private slashDebounceTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(host: PluginHost) {
    this.host = host;
  }

  register(): void {
    // Capture-phase Ctrl+L listener (takes precedence over browser/Obsidian address bar)
    this.host.registerDomEvent(document, "keydown", (evt: KeyboardEvent) => {
      if (!this.host.settings.enableQuoteShortcut) return;
      if (this.host.isPopoverOpen()) return;

      if ((evt.ctrlKey || evt.metaKey) && (evt.key === "l" || evt.key === "L")) {
        const activeView = this.host.app.workspace.getActiveViewOfType(MarkdownView);
        if (activeView && activeView.editor && activeView.editor.somethingSelected()) {
          evt.preventDefault();
          evt.stopPropagation();
          this.host.quoteSelection(activeView.editor, activeView);
        }
      }
    }, true);

    // Empty-line Space trigger
    this.host.registerDomEvent(document, "keydown", (evt: KeyboardEvent) => {
      if (!this.host.settings.enableSpaceTrigger) return;
      if (evt.key !== " " && evt.code !== "Space") return;
      if (this.host.isPopoverOpen()) return;

      const activeView = this.host.app.workspace.getActiveViewOfType(MarkdownView);
      if (!activeView || !activeView.editor) return;

      if (!activeView.containerEl.contains(evt.target as Node)) return;
      const targetEl = evt.target as HTMLElement;
      if (targetEl.classList && targetEl.classList.contains("inline-title")) return;
      if (targetEl.tagName === "INPUT" || targetEl.tagName === "TEXTAREA") return;

      const editor = activeView.editor;
      if (editor.somethingSelected()) return;

      const cursor = editor.getCursor();
      const lineText = editor.getLine(cursor.line);

      if (!lineText || lineText.trim() === "") {
        evt.preventDefault();
        this.host.openPopover(editor, activeView, { triggeredByEmptySpace: true });
      }
    });

    // Slash command (/ai) trigger
    this.host.registerDomEvent(document, "keydown", (evt: KeyboardEvent) => {
      if (!this.host.settings.enableSlashTrigger) return;
      if (this.host.isPopoverOpen()) return;
      if (evt.key !== "Enter" && evt.key !== " " && evt.code !== "Space" && evt.key !== "Tab") return;

      const activeView = this.host.app.workspace.getActiveViewOfType(MarkdownView);
      if (!activeView || !activeView.editor) return;
      if (!activeView.containerEl.contains(evt.target as Node)) return;
      const targetEl = evt.target as HTMLElement;
      if (targetEl.classList && targetEl.classList.contains("inline-title")) return;

      const editor = activeView.editor;
      if (editor.somethingSelected()) return;

      const cursor = editor.getCursor();
      const lineText = editor.getLine(cursor.line);
      if ((lineText || "").trim() === "/ai") {
        evt.preventDefault();
        evt.stopPropagation();
        this.clearSlashTimer();
        editor.setLine(cursor.line, "");
        editor.setCursor({ line: cursor.line, ch: 0 });
        this.host.openPopover(editor, activeView, { triggeredBySlash: true });
      }
    });

    this.host.registerDomEvent(document, "input", () => {
      if (!this.host.settings.enableSlashTrigger) return;
      if (this.host.isPopoverOpen()) return;
      this.clearSlashTimer();

      const activeView = this.host.app.workspace.getActiveViewOfType(MarkdownView);
      if (!activeView || !activeView.editor) return;

      const editor = activeView.editor;
      if (editor.somethingSelected()) return;

      const cursor = editor.getCursor();
      const lineText = editor.getLine(cursor.line);
      if ((lineText || "").trim() === "/ai") {
        this.slashDebounceTimer = setTimeout(() => {
          const currentView = this.host.app.workspace.getActiveViewOfType(MarkdownView);
          if (!currentView || !currentView.editor) return;
          const cur = currentView.editor.getCursor();
          const currentLine = currentView.editor.getLine(cur.line);
          if ((currentLine || "").trim() === "/ai" && !this.host.isPopoverOpen()) {
            currentView.editor.setLine(cur.line, "");
            currentView.editor.setCursor({ line: cur.line, ch: 0 });
            this.host.openPopover(currentView.editor, currentView, { triggeredBySlash: true });
          }
        }, 350);
      }
    });
  }

  private clearSlashTimer(): void {
    if (this.slashDebounceTimer) {
      clearTimeout(this.slashDebounceTimer);
      this.slashDebounceTimer = null;
    }
  }

  destroy(): void {
    this.clearSlashTimer();
  }
}
