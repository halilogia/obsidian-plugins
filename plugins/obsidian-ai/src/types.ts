import type { Editor, EditorPosition, MarkdownView, Plugin } from "obsidian";
import type { LangPref } from "./i18n";

export interface ObsidianAISettings {
  language: LangPref;
  apiUrl: string;
  model: string;
  temperature: number;
  enableSpaceTrigger: boolean;
  enableSelectionPill: boolean;
  enableSlashTrigger: boolean;
  enableQuoteShortcut: boolean;
  vaultSearchMaxFiles: number;
}

export interface ActionItem {
  id?: string;
  title: string;
  desc: string;
  icon: string;
  systemPrompt?: string;
  isVaultContext?: boolean;
  isDocumentContext?: boolean;
  isFrontmatter?: boolean;
  isCustom?: boolean;
  customPrompt?: string;
}

export interface PopoverOptions {
  triggeredByCommand?: boolean;
  triggeredByQuote?: boolean;
  triggeredByEmptySpace?: boolean;
  triggeredBySlash?: boolean;
  triggeredByPill?: boolean;
  triggeredByStatusBar?: boolean;
  initialPrompt?: string;
  quoteSelection?: boolean;
}

export interface CursorCoords {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface EditorInsertState {
  hasSelection: boolean;
  fromPos: EditorPosition | null;
  toPos: EditorPosition | null;
  initialCursor: EditorPosition | null;
  triggeredByEmptySpace: boolean;
  triggeredBySlash: boolean;
}

/** Minimal plugin host interface to decouple feature modules from main.ts. */
export interface PluginHost extends Pick<Plugin, "app" | "addCommand" | "addSettingTab" | "registerDomEvent"> {
  settings: ObsidianAISettings;
  isPopoverOpen(): boolean;
  openPopover(editor: Editor | null, view: MarkdownView | null, options?: PopoverOptions): void;
  quoteSelection(editor: Editor, view: MarkdownView): void;
  hideFloatingPill(): void;
  saveSettings(): Promise<void>;
  applyLanguageChange(): LangPref;
}
