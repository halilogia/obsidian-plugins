import { App, Notice } from "obsidian";
import { t } from "./i18n";

const BLOCKED_OS_EXTENSIONS = new Set([".exe", ".bat", ".cmd", ".ps1", ".vbs", ".msi"]);

function isBlockedOSPath(targetPath: string): boolean {
  const trimmed = targetPath.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith("\\\\") || trimmed.startsWith("//")) return true;
  const dotIdx = trimmed.lastIndexOf(".");
  if (dotIdx !== -1) {
    const ext = trimmed.slice(dotIdx).toLowerCase();
    if (BLOCKED_OS_EXTENSIONS.has(ext)) return true;
  }
  return false;
}

/* ---------- Yerel Dosya Açma ve Gezginde Gösterme Yardımcıları ---------- */
export function parseLocalFilePath(href: string): string | null {
  if (!href) return null;
  let raw = href.trim();
  if (raw.startsWith("file:///")) {
    raw = decodeURIComponent(raw.replace(/^file:\/\/\//, ""));
  } else if (raw.startsWith("file://")) {
    raw = decodeURIComponent(raw.replace(/^file:\/\//, ""));
  } else if (/^[a-zA-Z]:[\\\/]/.test(raw)) {
    // direct absolute Windows path
  } else {
    return null;
  }
  return raw.replace(/\//g, "\\");
}

export function resolveActualFilePath(app: App, targetPath: string): string | null {
  if (!targetPath) return null;
  const fs = typeof window !== "undefined" && (window as any).require ? (window as any).require("fs") : null;
  if (!fs) return targetPath;

  try {
    if (fs.existsSync(targetPath)) return targetPath;
  } catch (e) {
    console.debug("[AI Cockpit] resolveActualFilePath existsSync:", e);
  }

  const fileName = targetPath.split(/[\\\/]/).pop();
  if (!fileName) return targetPath;

  try {
    const activeFile = app.workspace.getActiveFile();
    if (activeFile) {
      const activeDir = activeFile.parent ? activeFile.parent.path : "";
      const vaultAdapter = app.vault.adapter as any;

      const candidates = [
        vaultAdapter.getFullPath ? vaultAdapter.getFullPath(activeDir + "/" + fileName) : null,
        vaultAdapter.getFullPath ? vaultAdapter.getFullPath(activeDir + "/artifacts/" + fileName) : null,
        vaultAdapter.getFullPath ? vaultAdapter.getFullPath(activeDir + "/brain/" + fileName) : null,
        vaultAdapter.getFullPath ? vaultAdapter.getFullPath(activeDir + "/brain/artifacts/" + fileName) : null
      ];

      const parts = activeDir.split(/[\\\/]/);
      if (parts.length > 0) {
        const projRoot = parts[0];
        if (vaultAdapter.getFullPath) {
          candidates.push(vaultAdapter.getFullPath(projRoot + "/brain/" + fileName));
          candidates.push(vaultAdapter.getFullPath(projRoot + "/brain/artifacts/" + fileName));
          candidates.push(vaultAdapter.getFullPath(projRoot + "/artifacts/" + fileName));
        }
      }

      for (const cand of candidates) {
        if (cand && fs.existsSync(cand)) {
          return cand;
        }
      }
    }
  } catch (err) {
    console.error("[AI Cockpit] resolveActualFilePath hatasi:", err);
  }

  return targetPath;
}

export function revealItemInOS(targetPath: string, app?: App): void {
  if (app) targetPath = resolveActualFilePath(app, targetPath) || targetPath;
  if (!targetPath) return;
  try {
    if (typeof window !== "undefined" && (window as any).require) {
      const { shell } = (window as any).require("electron");
      if (shell && shell.showItemInFolder) {
        shell.showItemInFolder(targetPath);
        new Notice(t("notice.revealedInFolder", { name: targetPath.split("\\").pop() }));
        return;
      }
    }
  } catch (err) {
    console.error("[AI Cockpit] showItemInFolder hatasi:", err);
  }
}

export function openPathInOS(targetPath: string, app?: App): void {
  if (app) targetPath = resolveActualFilePath(app, targetPath) || targetPath;
  if (!targetPath) return;
  if (isBlockedOSPath(targetPath)) {
    console.warn("[AI Cockpit] Blocked unsafe OS path:", targetPath);
    return;
  }
  try {
    if (typeof window !== "undefined" && (window as any).require) {
      const { shell } = (window as any).require("electron");
      if (shell && shell.openPath) {
        shell.openPath(targetPath);
        new Notice(t("notice.fileOpened", { name: targetPath.split("\\").pop() }));
        return;
      }
    }
  } catch (err) {
    console.error("[AI Cockpit] openPath hatasi:", err);
  }
}

export function revealVaultFolder(app: App, folderPath: string, openInOS?: boolean): void {
  if (!folderPath) return;
  folderPath = folderPath.replace(/^[\\/#]+|[\\/#]+$/g, "").trim();
  if (!folderPath) return;

  if (openInOS) {
    try {
      const vaultAdapter = app.vault.adapter as any;
      if (typeof window !== "undefined" && (window as any).require) {
        const path = (window as any).require("path");
        const fs = (window as any).require("fs");
        const basePath = vaultAdapter.getBasePath ? vaultAdapter.getBasePath() : (vaultAdapter.basePath || "");
        if (!basePath) {
          console.warn("[AI Cockpit] Vault base path unavailable; refusing OS open.");
          return;
        }
        const vaultRoot = path.resolve(basePath);
        const fullPath = path.resolve(vaultRoot, folderPath);
        const rel = path.relative(vaultRoot, fullPath);
        if (rel === ".." || rel.startsWith(".." + path.sep) || path.isAbsolute(rel)) {
          console.warn("[AI Cockpit] Blocked path traversal outside vault:", folderPath);
          return;
        }
        if (!fs.existsSync(fullPath) || !fs.statSync(fullPath).isDirectory()) {
          console.warn("[AI Cockpit] Refusing OS open for non-directory:", fullPath);
          return;
        }
        const { shell } = (window as any).require("electron");
        if (shell && shell.openPath) {
          shell.openPath(fullPath);
          new Notice(t("notice.folderOpened", { folder: folderPath }));
          return;
        }
      }
    } catch (e) {
      console.error("[AI Cockpit] Klasor acma hatasi:", e);
    }
    return;
  }

  try {
    const folder = app.vault.getAbstractFileByPath(folderPath);
    let leaves = app.workspace.getLeavesOfType("file-explorer");
    if (!leaves || !leaves.length) {
      const leftSplit = (app.workspace as any).leftSplit;
      if (leftSplit && leftSplit.collapsed) leftSplit.expand();
      leaves = app.workspace.getLeavesOfType("file-explorer");
    }

    if (leaves && leaves.length > 0) {
      const leaf = leaves[0];
      app.workspace.revealLeaf(leaf);
      const view = leaf.view as any;
      if (view) {
        if (folder && view.revealInFolder) {
          view.revealInFolder(folder);
        }
        if (view.fileItems && view.fileItems[folderPath]) {
          const item = view.fileItems[folderPath];
          if (item.setCollapsed) {
            item.setCollapsed(false);
          }
        }
      }
      new Notice(t("notice.folderFocused", { folder: folderPath }));
    }
  } catch (err) {
    console.error("[AI Cockpit] Gezginde klasor gosterme hatasi:", err);
  }
}
