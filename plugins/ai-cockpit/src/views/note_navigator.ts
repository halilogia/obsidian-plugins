import { App, Notice, TFile } from "obsidian";
import { t } from "../i18n";

export async function openNote(app: App, ...paths: string[]): Promise<void> {
  const all = app.vault.getMarkdownFiles();
  let file = paths
    .map((p) => app.vault.getAbstractFileByPath(p.replace(/\\/g, "/").replace(/^\//, "")))
    .find((f) => f instanceof TFile) as TFile | undefined;
  if (!file) {
    for (const p of paths) {
      const m = (p || "").match(/_\[([a-f0-9]{8,})\]/i);
      if (m) {
        const isReadme = p.toLowerCase().endsWith("readme.md");
        if (isReadme) {
          file = all.find((f) => f.path.includes(m[1]) && f.name.toLowerCase() === "readme.md");
        }
        if (!file) {
          file = all.find((f) => f.path.includes(m[1]));
        }
        if (file) break;
      }
    }
  }
  if (!file) {
    new Notice(t("notice.noteNotFound", { path: paths[0] }));
    return;
  }
  const ws = app.workspace;
  const leaf = ws.getLeaf("tab");
  if (leaf) {
    await leaf.openFile(file);
    ws.setActiveLeaf(leaf, { focus: true });
  }
}

export async function openNoteAtLine(
  app: App,
  filePath: string,
  lineNumber: number = 0,
  targetText: string = ""
): Promise<void> {
  const all = app.vault.getMarkdownFiles();
  let file = app.vault.getAbstractFileByPath(filePath.replace(/\\/g, "/").replace(/^\//, ""));
  if (!file || !(file instanceof TFile)) {
    const m = filePath.match(/_\[([a-f0-9]{8,})\]/i);
    file = m ? all.find((f) => f.path.includes(m[1])) : all.find((f) => f.name === filePath.split("/").pop());
  }
  if (!file || !(file instanceof TFile)) {
    new Notice(t("notice.noteNotFound", { path: filePath }));
    return;
  }
  const ws = app.workspace;
  const leaf = ws.getLeaf("tab");
  if (!leaf) return;

  await leaf.openFile(file, { eState: { line: lineNumber } });
  ws.setActiveLeaf(leaf, { focus: true });

  const focusAndScroll = () => {
    const view = leaf.view;
    const ed = view && (view as any).editor ? (view as any).editor : null;
    if (!ed) return;
    try {
      if (targetText && targetText.trim()) {
        const doc: string = ed.getValue();
        const clean = targetText.trim();
        let idx = doc.indexOf(clean);
        if (idx === -1) {
          idx = doc.indexOf(`==${clean}`);
        }
        if (idx === -1) {
          const clean30 = clean.slice(0, 30).trim();
          idx = doc.indexOf(clean30);
        }
        if (idx === -1) {
          const firstWords = clean.split(/\s+/).slice(0, 4).join(" ");
          idx = doc.indexOf(firstWords);
        }
        if (idx !== -1) {
          const pos = ed.offsetToPos(idx);
          lineNumber = pos.line;
          ed.focus();
          ed.setCursor(pos);
          ed.scrollIntoView({ from: pos, to: pos }, true);
          const selEnd = ed.offsetToPos(idx + Math.min(clean.length, 100));
          ed.setSelection(pos, selEnd);
          return;
        }
      }
      ed.focus();
      ed.setCursor({ line: lineNumber, ch: 0 });
      ed.scrollIntoView({ from: { line: lineNumber, ch: 0 }, to: { line: lineNumber, ch: 0 } }, true);
      const lineLen = (ed.getLine(lineNumber) || "").length;
      ed.setSelection({ line: lineNumber, ch: 0 }, { line: lineNumber, ch: lineLen });
    } catch (e) {
      console.warn("[ai-cockpit] scrollIntoView hatasi:", e);
    }
  };

  focusAndScroll();
  setTimeout(focusAndScroll, 50);
  setTimeout(focusAndScroll, 180);
}
