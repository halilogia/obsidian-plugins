import { App, Editor, MarkdownView, Notice } from "obsidian";
import type { CursorCoords, EditorInsertState } from "./types";
import { sanitizeModelOutput } from "./ai_client";
import { getLang, t } from "./i18n";

/** Retrieve screen coordinates for the current editor cursor position. */
export function getEditorCursorCoords(editor: Editor | null): CursorCoords | null {
  if (!editor) return null;
  try {
    const cursor = editor.getCursor();
    if (typeof (editor as any).posToOffset === "function") {
      const offset = (editor as any).posToOffset(cursor);
      if (typeof (editor as any).coordsAtPos === "function") {
        const coords = (editor as any).coordsAtPos(offset);
        if (coords && coords.top !== undefined && coords.left !== undefined) {
          return coords;
        }
      }
      if ((editor as any).cm && typeof (editor as any).cm.coordsAtPos === "function") {
        const coords = (editor as any).cm.coordsAtPos(offset);
        if (coords) return coords;
      }
    }
    if (typeof (editor as any).cursorCoords === "function") {
      const coords = (editor as any).cursorCoords(true, "window");
      if (coords) return coords;
    }
  } catch (e: any) {
    console.warn("[Obsidian AI] İmleç koordinatı alınamadı:", e.message);
  }
  return null;
}

/** Format selected text as a markdown blockquote prompt. */
export function buildQuotedBlock(selectedText: string): string {
  const lines = selectedText.trim().split("\n");
  return lines.map((line) => `> ${line}`).join("\n") + "\n\n";
}

/** Toggle `==highlight==` around the active editor selection, delegating to ai-cockpit if present. */
export function toggleSelectionHighlight(app: App, editor: Editor, activeView: MarkdownView): void {
  if (!editor) return;
  const cockpit = (app as any).plugins ? (app as any).plugins.plugins["ai-cockpit"] : null;
  if (cockpit && typeof cockpit.toggleSelectionHighlight === "function") {
    cockpit.toggleSelectionHighlight(editor, activeView);
    return;
  }
  const sel = editor.getSelection();
  if (!sel || !sel.trim()) return;
  const trimmed = sel.trim();
  if (trimmed.startsWith("==") && trimmed.endsWith("==") && trimmed.length >= 4) {
    editor.replaceSelection(trimmed.slice(2, -2));
  } else {
    editor.replaceSelection(`==${sel}==`);
  }
}

/** Resolve the effective context text from the editor (full document, selection, current line, or preceding text). */
export function getEffectiveContext(
  editor: Editor | null,
  hasSelection: boolean,
  selectedText: string,
  isDocContext: boolean = false
): string {
  if (!editor) return "";

  if (isDocContext) {
    try {
      return editor.getValue() || "";
    } catch (e: any) {
      console.warn("[Obsidian AI] Belge metni alinamadi:", e.message);
      return "";
    }
  }
  if (hasSelection) {
    return selectedText;
  }
  const cursor = editor.getCursor();
  const currentLine = editor.getLine(cursor.line);
  if (currentLine && currentLine.trim()) {
    return currentLine;
  }
  try {
    const offset = editor.posToOffset(cursor);
    const doc = editor.getValue();
    const start = Math.max(0, offset - 1500);
    return doc.slice(start, offset);
  } catch (e: any) {
    console.warn("[Obsidian AI] Imlec sonrasi metin alinamadi:", e.message);
    return "";
  }
}

/** Insert or replace YAML frontmatter at the top of the active editor document. */
export function applyFrontmatterToEditor(editor: Editor, rawOutput: string): void {
  const textToInsert = sanitizeModelOutput(rawOutput);
  if (!textToInsert) return;

  let cleanFM = textToInsert.trim();
  if (!cleanFM.startsWith("---")) {
    cleanFM = "---\n" + cleanFM;
  }
  if (!cleanFM.endsWith("---")) {
    cleanFM = cleanFM + "\n---";
  }

  const doc = editor.getValue();
  const fmMatch = doc.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/);
  if (fmMatch) {
    const lines = fmMatch[0].split("\n");
    const toPos = { line: lines.length - 1, ch: lines[lines.length - 1].length };
    editor.replaceRange(cleanFM + "\n\n", { line: 0, ch: 0 }, toPos);
  } else {
    editor.replaceRange(cleanFM + "\n\n", { line: 0, ch: 0 });
  }
  new Notice(t("notice.frontmatterApplied"));
}

/** Apply AI output to the editor in either replace or append mode. */
export function applyResultToEditor(
  editor: Editor,
  rawOutput: string,
  mode: "replace" | "append",
  state: EditorInsertState
): void {
  const textToInsert = sanitizeModelOutput(rawOutput);
  if (!textToInsert) return;

  if (mode === "replace") {
    if (state.hasSelection && state.fromPos && state.toPos) {
      editor.replaceRange(textToInsert, state.fromPos, state.toPos);
    } else if (state.triggeredByEmptySpace || state.triggeredBySlash) {
      if (state.initialCursor) {
        const line = state.initialCursor.line;
        editor.setLine(line, textToInsert);
        editor.setCursor({ line, ch: textToInsert.length });
      }
    } else if (state.initialCursor) {
      editor.replaceRange(textToInsert, state.initialCursor);
    }
  } else if (mode === "append") {
    if (state.hasSelection && state.toPos) {
      editor.replaceRange("\n\n" + textToInsert, state.toPos);
    } else if (state.initialCursor) {
      const line = state.initialCursor.line;
      const lineLen = editor.getLine(line).length;
      editor.replaceRange("\n\n" + textToInsert, { line, ch: lineLen });
    }
  }
}

/** Create a new markdown note in the vault containing the AI output and open it. */
export async function saveOutputToNewNote(app: App, rawOutput: string, lastPrompt: string): Promise<void> {
  const textToInsert = sanitizeModelOutput(rawOutput);
  if (!textToInsert) return;

  try {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    const dateStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;

    let titleBase = (lastPrompt || t("note.untitled")).replace(/[\\/:*?"<>|#^\[\]]/g, "").trim().slice(0, 30);
    if (!titleBase) titleBase = t("note.untitled");
    const filename = `AI - ${titleBase} (${dateStr}).md`;

    const locale = getLang() === "tr" ? "tr-TR" : "en-US";
    const fileContent = `# ${lastPrompt || t("note.aiResponse")}\n\n*${t("note.created", { date: now.toLocaleString(locale) })}*\n\n${textToInsert}\n`;
    const file = await app.vault.create(filename, fileContent);
    new Notice(t("notice.noteCreated", { filename }), 4000);

    const leaf = app.workspace.getLeaf(true);
    await leaf.openFile(file);
  } catch (err: any) {
    console.error("[Obsidian AI] Yeni nota kaydetme hatası:", err);
    new Notice(t("notice.noteSaveFailed", { error: err.message || String(err) }));
  }
}
