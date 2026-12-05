export const VIEW_TYPE = "ai-cockpit-view";
export const SESSIONS_FILE = ".obsidian/plugins/ai-cockpit/sessions.json";
export const HIGHLIGHTS_FILE = ".obsidian/plugins/ai-cockpit/highlights.json";
export const TIMELINE_FILE = "TIMELINE.html";
export const ACTIVITY_FILE = "AKTIVITE_VE_TOKEN_HARITASI.md";
export const POLL_MS = 30000;
export const DAY_CHUNK = 25;

/* İlk kolon aktivite belgesindeki alan etiketleridir (veri eşleşmesi, çevrilmez);
   ikinci kolon arayüzde t() ile çevrilen metin anahtarıdır. */
export const METRICS: [string, string][] = [
  ["Toplam Kullanıcı Promptu", "metrics.prompt"],
  ["Toplam Yakılan Token", "metrics.token"],
  ["Günlük Ortalama", "metrics.daily"],
  ["En Yüksek Token Günü", "metrics.peak"]
];

export const SVG_HIGHLIGHTER = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#eab308" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 11-6 6v3h3l6-6"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/></svg>`;
export const SVG_PEN = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 11-6 6v3h3l6-6"/><path d="m22 7-4.5-4.5c-.8-.8-2-.8-2.8 0l-5.2 5.2 7.3 7.3 5.2-5.2c.8-.8.8-2 0-2.8z"/></svg>`;
export const SVG_ARROW_DOWN = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M19 12l-7 7-7-7"/></svg>`;
export const SVG_ARROW_UP = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>`;
export const SVG_FOLDER_ICON = '<svg class="aic-folder-svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>';
export const SVG_BOOK_OPEN = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path></svg>`;
