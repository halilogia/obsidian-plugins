import { moment } from "obsidian";
import { TR } from "./locales/tr";
import { EN } from "./locales/en";

export type Lang = "tr" | "en";
export type LangPref = Lang | "auto";

let current: Lang = "tr";

/** Detect the active language from Obsidian's moment locale or localStorage. */
export function detectLang(): Lang {
  let code = "";
  try { code = moment.locale() || ""; } catch (e) { console.debug("[obsidian-ai][i18n] moment.locale", e); }
  if (!code) {
    try { code = window.localStorage.getItem("language") || ""; } catch (e) { console.debug("[obsidian-ai][i18n] localStorage", e); }
  }
  return code.toLowerCase().startsWith("tr") ? "tr" : "en";
}

/** Set the active language preference. */
export function setLangPref(pref: LangPref): void {
  current = pref === "auto" ? detectLang() : pref;
}

/** Get the currently active language. */
export function getLang(): Lang {
  return current;
}

/** Translate a key with optional interpolation variables. */
export function t(key: string, vars?: Record<string, string | number>): string {
  const table = current === "en" ? EN : TR;
  const raw = table[key] ?? TR[key] ?? key;
  if (!vars) return raw;
  return raw.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? String(vars[k]) : m));
}
