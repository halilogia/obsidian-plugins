// Obsidian vault note opening and workspace navigation helpers
import { App, Notice, TFile } from "obsidian";
import { t } from "./i18n";
import { DevLogEntry } from "./types";

export async function loadDevLogEntries(_app: App): Promise<DevLogEntry[]> {
  // Vault scanning disabled until the DevLog system is finalized.
  return [];
}

export async function openDevLogNote(app: App, filePath: string): Promise<void> {
  if (!filePath) return;
  const clean = filePath.replace(/\\/g, "/");
  let tfile: any = app.vault.getAbstractFileByPath(clean);
  if (!tfile) {
    const fileName = clean.split("/").pop();
    tfile = app.vault.getMarkdownFiles().find((f) => f.name === fileName);
  }

  if (tfile instanceof TFile) {
    const leaf = (app.workspace as any).getLeaf("split", "vertical");
    await leaf.openFile(tfile);
    new Notice(t("notice.noteOpened", { name: tfile.name }));
  } else {
    new Notice(t("notice.fileNotFound", { path: clean }));
  }
}

export function switchToCockpitView(app: App): void {
  const { workspace } = app;
  const cockpitLeaf: any = workspace.getLeavesOfType("ai-cockpit-view")[0];
  if (cockpitLeaf) {
    if (cockpitLeaf.tabHeaderEl && typeof cockpitLeaf.tabHeaderEl.click === "function") {
      cockpitLeaf.tabHeaderEl.click();
    }
    if (cockpitLeaf.parent && typeof cockpitLeaf.parent.selectTab === "function") {
      cockpitLeaf.parent.selectTab(cockpitLeaf);
    }
    workspace.setActiveLeaf(cockpitLeaf, { focus: true });
    workspace.revealLeaf(cockpitLeaf);
  } else {
    (app as any).commands.executeCommandById("ai-cockpit:open-cockpit");
  }
}
