import { Editor, EditorPosition, MarkdownView, Notice } from "obsidian";
import type { ActionItem, PluginHost, PopoverOptions } from "./types";
import { buildPromptContent, streamChatCompletion } from "./ai_client";
import {
  applyFrontmatterToEditor,
  applyResultToEditor,
  getEffectiveContext,
  getEditorCursorCoords,
  saveOutputToNewNote
} from "./editor_helpers";
import {
  renderActionItemsList,
  renderMenuView,
  renderStreamingErrorView,
  renderStreamingView,
  updateActionListSelection,
  updateStreamingOutputView
} from "./popover_views";
import { t } from "./i18n";

/** Floating inline AI popover: manages lifecycle, positioning, keyboard navigation, and orchestration. */
export class ObsidianAIPopover {
  host: PluginHost;
  editor: Editor | null;
  view: MarkdownView | null;
  options: PopoverOptions;
  isOpen: boolean;
  phase: "menu" | "streaming" | "done";
  selectedActionIndex: number;
  currentListItems: ActionItem[];
  abortController: AbortController | null;
  rawOutput: string;
  lastPrompt: string;
  lastSystemPrompt: string;
  isDocumentContext: boolean;
  isVaultContext: boolean;
  isFrontmatterAction: boolean;
  selectedText: string;
  hasSelection: boolean;
  initialCursor: EditorPosition | null;
  fromPos: EditorPosition | null;
  toPos: EditorPosition | null;
  triggeredByEmptySpace: boolean;
  containerEl: HTMLDivElement;
  inputEl?: HTMLTextAreaElement;
  listEl?: HTMLDivElement;
  sectionTitle?: HTMLDivElement;
  statusDot?: HTMLSpanElement;
  statusText?: HTMLSpanElement;
  outputBox?: HTMLDivElement;
  cursorEl?: HTMLSpanElement;
  private onCloseCallback?: () => void;

  constructor(
    host: PluginHost,
    editor: Editor | null,
    view: MarkdownView | null,
    options: PopoverOptions = {},
    onClose?: () => void
  ) {
    this.host = host;
    this.editor = editor || null;
    this.view = view || null;
    this.options = options;
    this.onCloseCallback = onClose;
    this.isOpen = true;
    this.phase = "menu";
    this.selectedActionIndex = 0;
    this.currentListItems = [];
    this.abortController = null;
    this.rawOutput = "";
    this.lastPrompt = "";
    this.lastSystemPrompt = "";
    this.isDocumentContext = false;
    this.isVaultContext = false;
    this.isFrontmatterAction = false;

    if (this.editor) {
      this.selectedText = this.editor.getSelection();
      this.hasSelection = !!(this.selectedText && this.selectedText.trim());
      this.initialCursor = this.editor.getCursor();
      this.fromPos = this.hasSelection ? this.editor.getCursor("from") : this.initialCursor;
      this.toPos = this.hasSelection ? this.editor.getCursor("to") : this.initialCursor;
    } else {
      this.selectedText = "";
      this.hasSelection = false;
      this.initialCursor = null;
      this.fromPos = null;
      this.toPos = null;
    }

    this.triggeredByEmptySpace = !!options.triggeredByEmptySpace;

    this.containerEl = document.createElement("div");
    this.containerEl.className = "obsidian-ai-popover";
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleClickOutside = this.handleClickOutside.bind(this);
  }

  render(): void {
    document.body.appendChild(this.containerEl);
    this.positionPopover();
    this.showMenu();

    window.addEventListener("keydown", this.handleKeyDown, true);
    setTimeout(() => {
      window.addEventListener("mousedown", this.handleClickOutside, true);
    }, 50);
  }

  positionPopover(): void {
    const popoverWidth = 480;
    const padding = 16;
    let left = (window.innerWidth - popoverWidth) / 2;
    let top = Math.max(40, (window.innerHeight - 400) / 2);

    if (this.editor && !this.options.triggeredByStatusBar) {
      const coords = getEditorCursorCoords(this.editor);
      if (coords) {
        left = Math.max(padding, Math.min(coords.left, window.innerWidth - popoverWidth - padding));
        const spaceBelow = window.innerHeight - coords.bottom;
        if (spaceBelow > 390 || spaceBelow > coords.top) {
          top = coords.bottom + 8;
        } else {
          top = Math.max(padding, coords.top - 390);
        }
      }
    }

    this.containerEl.style.left = `${Math.round(left)}px`;
    this.containerEl.style.top = `${Math.round(top)}px`;
  }

  private showMenu(): void {
    this.phase = "menu";
    const els = renderMenuView(
      this.containerEl,
      this.options,
      !!this.editor,
      this.hasSelection,
      (query) => this.refreshActionItems(query)
    );
    this.inputEl = els.inputEl;
    this.listEl = els.listEl;
    this.sectionTitle = els.sectionTitle;
    this.refreshActionItems(this.inputEl.value.trim());
  }

  private refreshActionItems(query: string): void {
    if (!this.listEl) return;
    const result = renderActionItemsList({
      listEl: this.listEl,
      sectionTitle: this.sectionTitle,
      query,
      options: this.options,
      hasEditor: !!this.editor,
      hasSelection: this.hasSelection,
      selectedActionIndex: this.selectedActionIndex,
      onSelectIndex: (idx) => {
        this.selectedActionIndex = idx;
        this.executeCurrentAction();
      }
    });
    this.currentListItems = result.items;
    this.selectedActionIndex = result.selectedIndex;
  }

  updateSelection(newIndex: number): void {
    if (!this.currentListItems || this.currentListItems.length === 0 || !this.listEl) return;
    this.selectedActionIndex = (newIndex + this.currentListItems.length) % this.currentListItems.length;
    updateActionListSelection(this.listEl, this.selectedActionIndex);
  }

  executeCurrentAction(): void {
    const rawVal = this.inputEl ? this.inputEl.value.trim() : "";
    if (!this.currentListItems || this.currentListItems.length === 0) {
      if (rawVal) {
        this.runStreaming(t("prompt.direct.system"), rawVal, "Obsidian AI", false, false);
      }
      return;
    }

    const selectedItem = this.currentListItems[this.selectedActionIndex] || this.currentListItems[0];
    if (!selectedItem) return;

    this.isFrontmatterAction = !!selectedItem.isFrontmatter;

    if (selectedItem.isCustom) {
      const prompt = selectedItem.customPrompt || rawVal;
      this.runStreaming(t("prompt.custom.system"), prompt, t("label.answer"), false, false);
    } else {
      const isDoc = !!selectedItem.isDocumentContext;
      const isVault = !!selectedItem.isVaultContext;
      const promptText = (rawVal && rawVal !== selectedItem.title)
        ? `${selectedItem.title}: ${rawVal}`
        : (isDoc ? t("prompt.doc.defaultInstruction") : (isVault ? t("prompt.vault.defaultInstruction") : selectedItem.title));

      this.runStreaming(selectedItem.systemPrompt || "", promptText, selectedItem.title, isDoc, isVault);
    }
  }

  async runStreaming(
    systemPrompt: string,
    userInstruction: string,
    displayLabel: string,
    isDocContext: boolean = false,
    isVaultContext: boolean = false
  ): Promise<void> {
    this.phase = "streaming";
    this.lastSystemPrompt = systemPrompt;
    this.lastPrompt = userInstruction;
    this.isDocumentContext = !!isDocContext;
    this.isVaultContext = !!isVaultContext;
    this.rawOutput = "";

    const viewEls = renderStreamingView(
      this.containerEl,
      displayLabel,
      !!this.editor,
      this.hasSelection,
      this.isFrontmatterAction,
      {
        getRawOutput: () => this.rawOutput,
        onClose: () => this.close(),
        onRetry: () => this.retry(),
        onSaveNewNote: () => this.saveToNewNote(),
        onApplyFrontmatter: () => this.applyFrontmatter(),
        onApplyResult: (mode) => this.applyResult(mode)
      }
    );
    this.statusDot = viewEls.statusDot;
    this.statusText = viewEls.statusText;
    this.outputBox = viewEls.outputBox;
    this.cursorEl = viewEls.cursorEl;

    const alreadyHasQuote = userInstruction.includes("> ");
    const contextText = (isVaultContext || alreadyHasQuote)
      ? ""
      : getEffectiveContext(this.editor, this.hasSelection, this.selectedText, isDocContext);

    const promptContent = await buildPromptContent({
      app: this.host.app,
      settings: this.host.settings,
      userInstruction,
      displayLabel,
      isDocContext: this.isDocumentContext,
      isVaultContext: this.isVaultContext,
      contextText,
      onStatusChange: (status) => {
        if (this.statusText) this.statusText.textContent = status;
      }
    });

    if (this.abortController) {
      this.abortController.abort();
    }
    this.abortController = new AbortController();

    try {
      await streamChatCompletion({
        settings: this.host.settings,
        systemPrompt,
        promptContent,
        signal: this.abortController.signal,
        onChunk: (delta) => {
          this.rawOutput += delta;
          updateStreamingOutputView(this.outputBox, this.cursorEl, this.rawOutput);
        }
      });
      this.finishStreaming(false);
    } catch (err: any) {
      if (err.name === "AbortError") return;
      console.error("[Obsidian AI] Akış Hatası:", err);
      new Notice(t("notice.serverStart"), 6000);
      this.phase = "done";
      renderStreamingErrorView(this.outputBox, this.cursorEl, this.statusText, t("error.connectionMessage"));
    }
  }

  finishStreaming(hasError: boolean): void {
    this.phase = "done";
    if (this.cursorEl && this.cursorEl.parentNode) {
      this.cursorEl.parentNode.removeChild(this.cursorEl);
    }
    if (this.statusDot && !hasError) {
      this.statusDot.className = "obsidian-ai-status-dot done";
    }
    if (this.statusText && !hasError) {
      this.statusText.textContent = t("status.done");
    }
  }

  retry(): void {
    if (!this.lastPrompt) return;
    this.runStreaming(this.lastSystemPrompt, this.lastPrompt, this.lastPrompt, this.isDocumentContext, this.isVaultContext);
  }

  async saveToNewNote(): Promise<void> {
    await saveOutputToNewNote(this.host.app, this.rawOutput, this.lastPrompt);
    this.close();
  }

  applyFrontmatter(): void {
    if (this.editor) {
      applyFrontmatterToEditor(this.editor, this.rawOutput);
    }
    this.close();
  }

  applyResult(mode: "replace" | "append"): void {
    if (!this.editor) {
      this.saveToNewNote();
      return;
    }

    applyResultToEditor(this.editor, this.rawOutput, mode, {
      hasSelection: this.hasSelection,
      fromPos: this.fromPos,
      toPos: this.toPos,
      initialCursor: this.initialCursor,
      triggeredByEmptySpace: this.triggeredByEmptySpace,
      triggeredBySlash: !!this.options.triggeredBySlash
    });
    this.close();
  }

  handleKeyDown(evt: KeyboardEvent): void {
    if (!this.isOpen) return;

    if (this.phase === "menu") {
      if (evt.key === "Escape") {
        evt.preventDefault();
        evt.stopPropagation();
        this.close();
      } else if (evt.key === "ArrowDown") {
        if (this.inputEl && this.inputEl === document.activeElement && this.inputEl.value.includes("\n")) {
          const isAtEnd = this.inputEl.selectionStart === this.inputEl.value.length;
          if (!isAtEnd) return;
        }
        evt.preventDefault();
        this.updateSelection(this.selectedActionIndex + 1);
      } else if (evt.key === "ArrowUp") {
        if (this.inputEl && this.inputEl === document.activeElement && this.inputEl.value.includes("\n")) {
          const isAtStart = this.inputEl.selectionStart === 0;
          if (!isAtStart) return;
        }
        evt.preventDefault();
        this.updateSelection(this.selectedActionIndex - 1);
      } else if (evt.key === "Enter") {
        if (evt.shiftKey) return;
        evt.preventDefault();
        this.executeCurrentAction();
      }
    } else {
      if (evt.key === "Escape") {
        evt.preventDefault();
        evt.stopPropagation();
        this.close();
      } else if (evt.key === "Enter" && evt.shiftKey) {
        evt.preventDefault();
        evt.stopPropagation();
        if (this.editor) {
          this.applyResult("append");
        } else {
          this.saveToNewNote();
        }
      } else if (evt.key === "Enter" && !evt.shiftKey) {
        evt.preventDefault();
        evt.stopPropagation();
        if (this.isFrontmatterAction && this.editor) {
          this.applyFrontmatter();
        } else if (this.editor) {
          this.applyResult("replace");
        } else {
          this.saveToNewNote();
        }
      } else if ((evt.ctrlKey || evt.metaKey) && (evt.key === "r" || evt.key === "R")) {
        evt.preventDefault();
        evt.stopPropagation();
        this.retry();
      }
    }
  }

  handleClickOutside(evt: MouseEvent): void {
    if (this.containerEl && !this.containerEl.contains(evt.target as Node)) {
      this.close();
    }
  }

  close(): void {
    if (!this.isOpen) return;
    this.isOpen = false;

    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }

    window.removeEventListener("keydown", this.handleKeyDown, true);
    window.removeEventListener("mousedown", this.handleClickOutside, true);

    if (this.containerEl && this.containerEl.parentNode) {
      this.containerEl.parentNode.removeChild(this.containerEl);
    }

    this.onCloseCallback?.();

    if (this.view && this.view.editor) {
      this.view.editor.focus();
    }
  }
}
