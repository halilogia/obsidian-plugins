// Theme state persistence and DOM application for DevLogView
import { Notice } from "obsidian";
import { t } from "./i18n";
import { SVG_ICONS } from "./icons";

const THEME_STORAGE_KEY = "devlog-viewer-theme";

export function initTheme(contentEl: HTMLElement): void {
  let initialTheme = "dark";
  try {
    initialTheme = localStorage.getItem(THEME_STORAGE_KEY) || (document.body.classList.contains("theme-light") ? "light" : "dark");
  } catch (e) {
    console.debug("[DevLog] localStorage theme read fallback:", e);
    initialTheme = document.body.classList.contains("theme-light") ? "light" : "dark";
  }
  applyTheme(contentEl, initialTheme);

  const themeBtn = contentEl.querySelector("#devlogThemeToggle");
  if (themeBtn) {
    themeBtn.addEventListener("click", () => toggleTheme(contentEl));
  }
}

export function toggleTheme(contentEl: HTMLElement): void {
  const cur = contentEl.getAttribute("data-theme") || "dark";
  const next = cur === "dark" ? "light" : "dark";
  try {
    localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch (e) {
    console.debug("[DevLog] localStorage theme save failed:", e);
  }
  applyTheme(contentEl, next, true);
}

export function applyTheme(contentEl: HTMLElement, theme: string, showNotice: boolean = false): void {
  contentEl.setAttribute("data-theme", theme);
  contentEl.classList.toggle("theme-light-mode", theme === "light");
  contentEl.classList.toggle("theme-dark-mode", theme === "dark");
  const themeBtn = contentEl.querySelector("#devlogThemeToggle");
  if (themeBtn) {
    if (theme === "dark") {
      themeBtn.innerHTML = SVG_ICONS.sun;
      themeBtn.setAttribute("title", t("view.header.themeToLight"));
    } else {
      themeBtn.innerHTML = SVG_ICONS.moon;
      themeBtn.setAttribute("title", t("view.header.themeToDark"));
    }
  }
  if (showNotice) {
    new Notice(theme === "dark" ? t("notice.themeDark") : t("notice.themeLight"));
  }
}
