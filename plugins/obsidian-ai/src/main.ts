import { Editor, MarkdownView, Plugin } from "obsidian";
import type { ObsidianAISettings, PluginHost, PopoverOptions } from "./types";
import { SVG_ICONS } from "./icons";
import { DEFAULT_SETTINGS, ObsidianAISettingTab } from "./settings";
import { ObsidianAIPopover } from "./popover";
import { SelectionPillController } from "./selection_pill";
import { TriggerManager } from "./triggers";
import { registerCommands } from "./commands";
import { buildQuotedBlock } from "./editor_helpers";
import { setLangPref, t, type LangPref } from "./i18n";

export default class ObsidianAIPlugin extends Plugin implements PluginHost {
  settings: ObsidianAISettings;
  currentPopover: ObsidianAIPopover | null = null;
  statusBarEl: HTMLElement | null = null;
  private pillController: SelectionPillController | null = null;
  private triggerManager: TriggerManager | null = null;

  async onload(): Promise<void> {
    await this.loadSettings();
    setLangPref(this.settings.language ?? "auto");

    registerCommands(this);

    this.triggerManager = new TriggerManager(this);
    this.triggerManager.register();

    this.pillController = new SelectionPillController(this);
    if (this.settings.enableSelectionPill) {
      this.pillController.create();
    }

    this.statusBarEl = this.addStatusBarItem();
    this.statusBarEl.addClass("obsidian-ai-status-bar-item");
    this.statusBarEl.innerHTML = `<span class="obsidian-ai-status-icon">${SVG_ICONS.sparkleGold}</span><span class="obsidian-ai-status-text">Obsidian AI</span>`;
    this.statusBarEl.setAttribute("title", t("status.title"));
    this.statusBarEl.setAttribute("aria-label", t("status.aria"));
    this.registerDomEvent(this.statusBarEl, "click", () => {
      const activeView = this.app.workspace.getActiveViewOfType(MarkdownView);
      const editor = activeView ? activeView.editor : null;
      this.openPopover(editor, activeView, { triggeredByStatusBar: true });
    });

    this.addSettingTab(new ObsidianAISettingTab(this.app, this));
  }

  isPopoverOpen(): boolean {
    return !!(this.currentPopover && this.currentPopover.isOpen);
  }

  quoteSelection(editor: Editor, activeView: MarkdownView): void {
    if (!editor) return;
    const selectedText = editor.getSelection();
    if (!selectedText || !selectedText.trim()) return;

    this.openPopover(editor, activeView, {
      triggeredByQuote: true,
      initialPrompt: buildQuotedBlock(selectedText),
      quoteSelection: true
    });
  }

  hideFloatingPill(): void {
    this.pillController?.hide();
  }

  openPopover(editor: Editor | null, view: MarkdownView | null, options: PopoverOptions = {}): void {
    this.hideFloatingPill();

    if (this.currentPopover) {
      this.currentPopover.close();
    }

    const popover = new ObsidianAIPopover(this, editor, view, options, () => {
      if (this.currentPopover === popover) {
        this.currentPopover = null;
      }
    });
    this.currentPopover = popover;
    popover.render();
  }

  applyLanguageChange(): LangPref {
    setLangPref(this.settings.language ?? "auto");

    if (this.statusBarEl) {
      this.statusBarEl.setAttribute("title", t("status.title"));
      this.statusBarEl.setAttribute("aria-label", t("status.aria"));
    }

    this.pillController?.refreshLanguage();

    if (this.currentPopover) {
      const { editor, view, options } = this.currentPopover;
      this.currentPopover.close();
      this.openPopover(editor, view, options);
    }

    return this.settings.language ?? "auto";
  }

  onunload(): void {
    this.triggerManager?.destroy();
    this.triggerManager = null;

    if (this.currentPopover) {
      this.currentPopover.close();
    }

    this.pillController?.destroy();
    this.pillController = null;
  }

  async loadSettings(): Promise<void> {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }

  static __test = {
    DEFAULT_SETTINGS,
    SVG_ICONS
  };
}
