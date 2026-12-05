import { Notice } from "obsidian";
import type { ActionItem, PopoverOptions } from "./types";
import { SVG_ICONS } from "./icons";
import { getActions } from "./actions";
import { sanitizeModelOutput } from "./ai_client";
import { t } from "./i18n";

export interface MenuViewElements {
  inputEl: HTMLTextAreaElement;
  listEl: HTMLDivElement;
  sectionTitle: HTMLDivElement;
}

export interface StreamingViewElements {
  statusDot: HTMLSpanElement;
  statusText: HTMLSpanElement;
  outputBox: HTMLDivElement;
  cursorEl: HTMLSpanElement;
}

export interface ActionBarCallbacks {
  getRawOutput: () => string;
  onClose: () => void;
  onRetry: () => void;
  onSaveNewNote: () => void;
  onApplyFrontmatter: () => void;
  onApplyResult: (mode: "replace" | "append") => void;
}

/** Resolve the section header text based on trigger context. */
export function resolveSectionTitle(options: PopoverOptions, hasEditor: boolean, hasSelection: boolean): string {
  if (options.triggeredByQuote) return t("popover.section.quote");
  if (!hasEditor) return t("popover.section.noEditor");
  if (hasSelection) return t("popover.section.selection");
  return t("popover.section.default");
}

/** Render the command/prompt menu view inside `containerEl`. */
export function renderMenuView(
  containerEl: HTMLElement,
  options: PopoverOptions,
  hasEditor: boolean,
  hasSelection: boolean,
  onInputChange: (query: string) => void
): MenuViewElements {
  containerEl.innerHTML = "";

  const headerEl = document.createElement("div");
  headerEl.className = "obsidian-ai-header";

  const iconEl = document.createElement("div");
  iconEl.className = "obsidian-ai-sparkle-icon";
  iconEl.innerHTML = options.triggeredByQuote ? SVG_ICONS.quote : SVG_ICONS.sparkleGold;

  const inputEl = document.createElement("textarea");
  inputEl.rows = 1;
  inputEl.className = "obsidian-ai-input";

  if (options.triggeredByQuote) {
    inputEl.placeholder = t("popover.placeholder.quote");
  } else if (!hasEditor) {
    inputEl.placeholder = t("popover.placeholder.noEditor");
  } else if (hasSelection) {
    inputEl.placeholder = t("popover.placeholder.selection");
  } else {
    inputEl.placeholder = t("popover.placeholder.default");
  }

  const hintEl = document.createElement("span");
  hintEl.className = "obsidian-ai-hint-badge";
  hintEl.textContent = "Esc";

  headerEl.appendChild(iconEl);
  headerEl.appendChild(inputEl);
  headerEl.appendChild(hintEl);
  containerEl.appendChild(headerEl);

  const sectionTitle = document.createElement("div");
  sectionTitle.className = "obsidian-ai-section-title";
  sectionTitle.textContent = resolveSectionTitle(options, hasEditor, hasSelection);
  containerEl.appendChild(sectionTitle);

  const listEl = document.createElement("div");
  listEl.className = "obsidian-ai-action-list";
  containerEl.appendChild(listEl);

  const autoResize = () => {
    inputEl.style.height = "auto";
    inputEl.style.height = Math.min(inputEl.scrollHeight, 140) + "px";
  };

  inputEl.addEventListener("input", () => {
    autoResize();
    onInputChange(inputEl.value.trim());
  });

  if (options.initialPrompt) {
    inputEl.value = options.initialPrompt;
    setTimeout(() => {
      autoResize();
      inputEl.focus();
      const len = inputEl.value.length;
      inputEl.setSelectionRange(len, len);
    }, 25);
  } else {
    setTimeout(() => {
      inputEl.focus();
    }, 20);
  }

  return { inputEl, listEl, sectionTitle };
}

/** Build and render the filtered list of action items, returning the resolved items and clamped index. */
export function renderActionItemsList(params: {
  listEl: HTMLDivElement;
  sectionTitle?: HTMLDivElement;
  query: string;
  options: PopoverOptions;
  hasEditor: boolean;
  hasSelection: boolean;
  selectedActionIndex: number;
  onSelectIndex: (idx: number) => void;
}): { items: ActionItem[]; selectedIndex: number } {
  const { listEl, sectionTitle, query, options, hasEditor, hasSelection, onSelectIndex } = params;
  let selectedIndex = params.selectedActionIndex;

  listEl.innerHTML = "";
  const items: ActionItem[] = [];
  const q = (query || "").toLowerCase();

  if (q.length > 0) {
    if (sectionTitle) sectionTitle.textContent = t("popover.section.custom");

    const isMultiline = query.includes("\n");
    const cleanSingle = isMultiline
      ? (query.replace(/^[>\s\n]+/g, "").split("\n").filter(Boolean).pop() || t("popover.custom.fallback"))
      : query;

    const customItem: ActionItem = {
      isCustom: true,
      title: t("popover.custom.title", { text: `${cleanSingle.slice(0, 48)}${cleanSingle.length > 48 ? "..." : ""}` }),
      desc: options.triggeredByQuote
        ? t("popover.custom.desc.quote")
        : (hasSelection
            ? t("popover.custom.desc.selection")
            : (hasEditor ? t("popover.custom.desc.editor") : t("popover.custom.desc.noEditor"))),
      icon: SVG_ICONS.sparkleGold,
      customPrompt: query
    };
    items.push(customItem);
  } else if (sectionTitle) {
    sectionTitle.textContent = resolveSectionTitle(options, hasEditor, hasSelection);
  }

  const matchingActions = getActions().filter((action) => {
    if (!q) return true;
    return action.title.toLowerCase().includes(q) || action.desc.toLowerCase().includes(q);
  });

  matchingActions.forEach((a) => items.push(a));

  if (items.length === 0) {
    const emptyEl = document.createElement("div");
    emptyEl.className = "obsidian-ai-empty-state";
    emptyEl.textContent = t("popover.empty");
    listEl.appendChild(emptyEl);
    return { items, selectedIndex: -1 };
  }

  if (selectedIndex >= items.length || selectedIndex < 0) {
    selectedIndex = 0;
  }

  items.forEach((item, idx) => {
    const itemEl = document.createElement("div");
    itemEl.className = `obsidian-ai-action-item ${idx === selectedIndex ? "is-selected" : ""} ${item.isCustom ? "is-custom-prompt" : ""}`;
    itemEl.dataset.index = String(idx);

    const actionIcon = document.createElement("div");
    actionIcon.className = "obsidian-ai-action-icon";
    actionIcon.innerHTML = item.icon;

    const textsEl = document.createElement("div");
    textsEl.className = "obsidian-ai-action-texts";

    const titleEl = document.createElement("span");
    titleEl.className = "obsidian-ai-action-title";
    titleEl.textContent = item.title;

    const descEl = document.createElement("span");
    descEl.className = "obsidian-ai-action-desc";
    descEl.textContent = item.desc;

    textsEl.appendChild(titleEl);
    textsEl.appendChild(descEl);

    const keyEl = document.createElement("span");
    keyEl.className = "obsidian-ai-action-key";
    keyEl.textContent = "Enter";

    itemEl.appendChild(actionIcon);
    itemEl.appendChild(textsEl);
    itemEl.appendChild(keyEl);

    itemEl.addEventListener("click", () => onSelectIndex(idx));
    listEl.appendChild(itemEl);
  });

  return { items, selectedIndex };
}

/** Update the `.is-selected` highlight in the action list and scroll into view. */
export function updateActionListSelection(listEl: HTMLDivElement, selectedIndex: number): void {
  const items = listEl.querySelectorAll(".obsidian-ai-action-item");
  items.forEach((item, idx) => {
    if (idx === selectedIndex) {
      item.classList.add("is-selected");
      item.scrollIntoView({ block: "nearest" });
    } else {
      item.classList.remove("is-selected");
    }
  });
}

/** Render the streaming output container and action bar inside `containerEl`. */
export function renderStreamingView(
  containerEl: HTMLElement,
  displayLabel: string,
  hasEditor: boolean,
  hasSelection: boolean,
  isFrontmatterAction: boolean,
  callbacks: ActionBarCallbacks
): StreamingViewElements {
  containerEl.innerHTML = "";

  const outputContainer = document.createElement("div");
  outputContainer.className = "obsidian-ai-output-container";

  const statusRow = document.createElement("div");
  statusRow.className = "obsidian-ai-status-row";

  const statusLabel = document.createElement("div");
  statusLabel.className = "obsidian-ai-status-label";

  const statusDot = document.createElement("span");
  statusDot.className = "obsidian-ai-status-dot";

  const statusText = document.createElement("span");
  statusText.textContent = t("status.writing", { label: displayLabel });

  statusLabel.appendChild(statusDot);
  statusLabel.appendChild(statusText);

  const escHint = document.createElement("span");
  escHint.className = "obsidian-ai-hint-badge";
  escHint.textContent = t("status.stopEsc");

  statusRow.appendChild(statusLabel);
  statusRow.appendChild(escHint);

  const outputBox = document.createElement("div");
  outputBox.className = "obsidian-ai-output";

  const cursorEl = document.createElement("span");
  cursorEl.className = "obsidian-ai-cursor";
  outputBox.appendChild(cursorEl);

  outputContainer.appendChild(statusRow);
  outputContainer.appendChild(outputBox);
  containerEl.appendChild(outputContainer);

  renderActionBar(containerEl, hasEditor, hasSelection, isFrontmatterAction, callbacks);

  return { statusDot, statusText, outputBox, cursorEl };
}

/** Update the streaming output box with sanitized text and keep the cursor indicator at the end. */
export function updateStreamingOutputView(
  outputBox: HTMLDivElement | undefined,
  cursorEl: HTMLSpanElement | undefined,
  rawOutput: string
): void {
  if (!outputBox) return;
  outputBox.textContent = sanitizeModelOutput(rawOutput);
  if (cursorEl) {
    outputBox.appendChild(cursorEl);
  }
  outputBox.scrollTop = outputBox.scrollHeight;
}

/** Render a connection/streaming error state inside `outputBox`. */
export function renderStreamingErrorView(
  outputBox: HTMLDivElement | undefined,
  cursorEl: HTMLSpanElement | undefined,
  statusText: HTMLSpanElement | undefined,
  message: string
): void {
  if (cursorEl && cursorEl.parentNode) {
    cursorEl.parentNode.removeChild(cursorEl);
  }
  if (statusText) {
    statusText.textContent = t("status.connectionError");
  }

  const errorBox = document.createElement("div");
  errorBox.className = "obsidian-ai-error-box";
  const titleEl = document.createElement("strong");
  titleEl.textContent = t("error.connectionTitle");
  const msgEl = document.createElement("span");
  msgEl.textContent = message;
  errorBox.appendChild(titleEl);
  errorBox.appendChild(msgEl);
  if (outputBox) {
    outputBox.innerHTML = "";
    outputBox.appendChild(errorBox);
  }
}

function renderActionBar(
  containerEl: HTMLElement,
  hasEditor: boolean,
  hasSelection: boolean,
  isFrontmatterAction: boolean,
  callbacks: ActionBarCallbacks
): void {
  const actionBar = document.createElement("div");
  actionBar.className = "obsidian-ai-action-bar";

  const btnCancel = document.createElement("button");
  btnCancel.className = "obsidian-ai-btn obsidian-ai-btn-ghost";
  btnCancel.innerHTML = `<span>${t("button.cancel")}</span><kbd>Esc</kbd>`;
  btnCancel.addEventListener("click", callbacks.onClose);

  const btnRetry = document.createElement("button");
  btnRetry.className = "obsidian-ai-btn obsidian-ai-btn-ghost";
  btnRetry.innerHTML = `${SVG_ICONS.refresh}<span>${t("button.retry")}</span><kbd>Ctrl+R</kbd>`;
  btnRetry.addEventListener("click", callbacks.onRetry);

  const btnCopy = document.createElement("button");
  btnCopy.className = "obsidian-ai-btn obsidian-ai-btn-secondary obsidian-ai-btn-copy";
  btnCopy.innerHTML = `${SVG_ICONS.copy}<span>${t("button.copy")}</span>`;
  btnCopy.addEventListener("click", async () => {
    const textToInsert = sanitizeModelOutput(callbacks.getRawOutput());
    if (!textToInsert) return;
    try {
      await navigator.clipboard.writeText(textToInsert);
      btnCopy.innerHTML = `${SVG_ICONS.checkSmall}<span>${t("button.copied")}</span>`;
      btnCopy.classList.add("is-copied");
      new Notice(t("notice.copied"));
      setTimeout(() => {
        if (btnCopy) {
          btnCopy.innerHTML = `${SVG_ICONS.copy}<span>${t("button.copy")}</span>`;
          btnCopy.classList.remove("is-copied");
        }
      }, 1800);
    } catch (err: any) {
      console.warn("[Obsidian AI] Kopyalama hatasi:", err.message);
      new Notice(t("notice.copyFailed"));
    }
  });

  const btnSaveNew = document.createElement("button");
  btnSaveNew.className = "obsidian-ai-btn obsidian-ai-btn-secondary";
  btnSaveNew.innerHTML = `${SVG_ICONS.save}<span>${t("button.saveNewNote")}</span>`;
  btnSaveNew.addEventListener("click", callbacks.onSaveNewNote);

  actionBar.appendChild(btnCancel);
  actionBar.appendChild(btnRetry);
  actionBar.appendChild(btnCopy);
  actionBar.appendChild(btnSaveNew);

  if (hasEditor) {
    if (isFrontmatterAction) {
      const btnFrontmatter = document.createElement("button");
      btnFrontmatter.className = "obsidian-ai-btn obsidian-ai-btn-primary obsidian-ai-btn-frontmatter";
      btnFrontmatter.innerHTML = `${SVG_ICONS.tags}<span>${t("button.addFrontmatter")}</span><kbd>Enter</kbd>`;
      btnFrontmatter.addEventListener("click", callbacks.onApplyFrontmatter);
      actionBar.appendChild(btnFrontmatter);
    } else {
      const btnAppend = document.createElement("button");
      btnAppend.className = "obsidian-ai-btn obsidian-ai-btn-secondary";
      btnAppend.innerHTML = `<span>${t("button.append")}</span><kbd>Shift+Enter</kbd>`;
      btnAppend.addEventListener("click", () => callbacks.onApplyResult("append"));

      const btnReplace = document.createElement("button");
      btnReplace.className = "obsidian-ai-btn obsidian-ai-btn-primary";
      btnReplace.innerHTML = `<span>${hasSelection ? t("button.replace") : t("button.accept")}</span><kbd>Enter</kbd>`;
      btnReplace.addEventListener("click", () => callbacks.onApplyResult("replace"));

      actionBar.appendChild(btnAppend);
      actionBar.appendChild(btnReplace);
    }
  } else {
    btnSaveNew.className = "obsidian-ai-btn obsidian-ai-btn-primary";
    btnSaveNew.innerHTML = `${SVG_ICONS.save}<span>${t("button.saveNewNote")}</span><kbd>Enter</kbd>`;
  }

  containerEl.appendChild(actionBar);
}
