// Text escaping, URL sanitization, number formatting, and search highlighting
import { getLang } from "./i18n";

export function escapeHtml(str: any): string {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function sanitizeUrl(url: any): string {
  if (!url) return "";
  const raw = String(url).trim();
  if (!raw) return "";
  const cleaned = raw.replace(/[\u0000-\u0020]+/g, "");
  const schemeMatch = cleaned.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):/);
  if (schemeMatch) {
    const scheme = schemeMatch[1].toLowerCase();
    if (scheme === "http" || scheme === "https" || scheme === "app" || scheme === "obsidian") {
      return raw;
    }
    return "";
  }
  if (cleaned.startsWith("//")) return "";
  return raw;
}

export function formatNumber(num: number | null | undefined): string {
  if (num === null || num === undefined) return "-";
  return Number(num).toLocaleString(getLang() === "tr" ? "tr-TR" : "en-US");
}

export function highlightText(text: string, query: string): string {
  if (!text) return "";
  if (!query) return escapeHtml(text);
  const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`(${escapedQuery})`, "gi");
  const parts = text.split(regex);
  return parts.map((part) => {
    if (part.toLowerCase() === query.toLowerCase()) {
      return `<mark class="search-match">${escapeHtml(part)}</mark>`;
    }
    return escapeHtml(part);
  }).join("");
}
