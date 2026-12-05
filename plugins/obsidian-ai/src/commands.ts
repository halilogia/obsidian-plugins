import { MarkdownView } from "obsidian";
import type { PluginHost } from "./types";
import { t } from "./i18n";

/** Register Obsidian AI palette commands and hotkeys. */
export function registerCommands(host: PluginHost): void {
  host.addCommand({
    id: "open-obsidian-ai",
    name: t("command.inline.name"),
    hotkeys: [
      {
        modifiers: ["Mod"],
        key: "j"
      }
    ],
    callback: () => {
      const activeView = host.app.workspace.getActiveViewOfType(MarkdownView);
      const editor = activeView ? activeView.editor : null;
      host.openPopover(editor, activeView, { triggeredByCommand: true });
    }
  });

  host.addCommand({
    id: "quote-selection-to-obsidian-ai",
    name: t("command.quote.name"),
    hotkeys: [
      {
        modifiers: ["Mod"],
        key: "l"
      }
    ],
    checkCallback: (checking: boolean) => {
      const activeView = host.app.workspace.getActiveViewOfType(MarkdownView);
      if (!activeView || !activeView.editor) return false;
      if (!activeView.editor.somethingSelected()) return false;
      if (checking) return true;
      host.quoteSelection(activeView.editor, activeView);
      return true;
    }
  });
}
