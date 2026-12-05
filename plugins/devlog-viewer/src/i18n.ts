import { moment } from "obsidian";

export type Lang = "tr" | "en";
export type LangPref = Lang | "auto";

const TR: Record<string, string> = {
  // Ortak
  "common.all": "Tümü",
  "common.or": "veya",
  "common.close": "Kapat",
  "common.refresh": "Yenile",
  "common.recordCount": "{count} kayıt",
  "common.generic": "Genel",
  "common.defaultHeadline": "DevLog Kaydı",
  "common.learningProposal": "Öğrenilen Ders (Learning Proposal)",
  "common.learnOutcome": "Kazanım başarıyla doğrulandı",

  // Plugin kabuğu
  "plugin.ribbon": "DevLog: Mühendislik Günlüğü",
  "cmd.open": "Mühendislik Günlüğünü Aç",
  "cmd.openNewTab": "DevLog'u Yeni Sekmede Aç",
  "cmd.openSplit": "DevLog'u Yan Bölmede Aç",
  "cmd.toggleTheme": "DevLog: Temayı Değiştir",

  // Görünüm başlığı
  "view.header.toCockpit": "AI Kokpit",
  "view.header.toCockpitTitle": "AI Kokpit Sekmesine Geç",
  "view.header.reloadTitle": "Günlükleri Yeniden Tara",
  "view.header.themeToggleAria": "Tema Değiştir",
  "view.header.themeToLight": "Aydınlık moda geç",
  "view.header.themeToDark": "Karanlık moda geç",

  // Arama
  "view.search.openTitle": "Arama Penceresini Aç",
  "view.search.placeholder": "Başlık, içerik, etiket veya dosya ara...",
  "view.search.dialogAria": "DevLog Arama",
  "view.search.inputPlaceholder": "DevLog'larda ara: başlık, içerik, dosya, etiket...",
  "view.search.closeAria": "Aramayı Kapat",
  "view.search.navigate": "Gezin",
  "view.search.gotoCard": "Karta Git",
  "view.search.empty": "Eşleşen DevLog kaydı bulunamadı.",
  "view.search.dayEntry": "Gün {day} #{entry}",

  // Filtreler
  "view.filters.navAria": "Zaman, Proje ve Etiket Filtreleri",
  "view.filters.timeAria": "Zaman Aralığı",
  "view.filters.timeLabel": "Zaman:",
  "view.filters.projectLabel": "Proje:",
  "view.filters.tagsLabel": "# Etiketler",
  "view.filters.tagsToggleTitle": "Etiket filtresini aç/kapat",
  "filters.range.week": "Son 1 Hafta",
  "filters.range.month": "Son 1 Ay",
  "filters.range.year": "Son 1 Yıl",

  // Metro rayı
  "view.metro.aria": "DevLog Metro Durakları",
  "view.metro.stopAria": "{project} Gün {day}: {headline}",
  "view.metro.dayShort": "G{day}#{entry}",

  // Durumlar
  "view.loading": "Günlükler taranıyor...",
  "view.footer.count": "{count} DevLog kaydı",
  "view.empty.noneTitle": "Henüz kayıtlı DevLog bulunamadı",
  "view.empty.noneDesc": "Yeni bir mühendislik günlüğü oluşturulduğunda burada listelenecektir.",
  "view.empty.filteredDesc": "Seçili filtrelere uygun DevLog kaydı bulunamadı.",
  "view.empty.resetFilters": "Filtreleri Temizle",
  "view.image.alt": "Görsel önizleme",

  // Kart
  "card.day": "Gün {day}",
  "card.learned": "Öğrenilen Ders",
  "card.learnedTitle": "/learn komutu ile kalıcılaştırılan mühendislik kazanımı",
  "card.verified": "Doğrulandı",
  "card.partial": "Kısmi Doğrulandı",
  "card.failed": "Başarısız",
  "card.unverified": "Doğrulanmadı",
  "card.openNote": "Notu Aç",
  "card.openNoteTitle": "Notu Obsidian içinde aç",
  "card.stats.messages": "mesaj",
  "card.stats.tokens": "token",
  "card.stats.commits": "commit",
  "card.stats.files": "dosya",
  "card.details": "DevLog Detayları ve Kayıtlar",
  "card.media.title": "Ekran Görüntüleri & Kanıtlar:",
  "card.media.alt": "Ekran Görüntüsü",
  "card.diffTitle": "+{added} / -{deleted} satır",
  "card.git.title": "Git Değişiklikleri",
  "card.git.files": "Değişen Dosyalar ({count})",
  "card.references": "İlgili Bağlantılar:",

  // Bildirimler
  "notice.rescanning": "DevLog yeniden taranıyor...",
  "notice.scanDone": "Tarama tamamlandı: {count} DevLog kaydı.",
  "notice.themeDark": "DevLog: Karanlık tema uygulandı",
  "notice.themeLight": "DevLog: Aydınlık tema uygulandı",
  "notice.noteOpened": "Açıldı: {name}",
  "notice.fileNotFound": "Dosya bulunamadı: {path}",

  // Ayarlar
  "settings.language.name": "Dil",
  "settings.language.desc": "Arayüz dilini seçin.",
  "settings.language.auto": "Otomatik (Obsidian)",
  "settings.language.tr": "Türkçe",
  "settings.language.en": "English"
};

const EN: Record<string, string> = {
  // Common
  "common.all": "All",
  "common.or": "or",
  "common.close": "Close",
  "common.refresh": "Refresh",
  "common.recordCount": "{count} entries",
  "common.generic": "General",
  "common.defaultHeadline": "DevLog Entry",
  "common.learningProposal": "Lessons Learned (Learning Proposal)",
  "common.learnOutcome": "Lesson verified successfully",

  // Plugin shell
  "plugin.ribbon": "DevLog: Engineering Log",
  "cmd.open": "Open Engineering Log",
  "cmd.openNewTab": "Open DevLog in New Tab",
  "cmd.openSplit": "Open DevLog in Side Split",
  "cmd.toggleTheme": "DevLog: Toggle Theme",

  // View header
  "view.header.toCockpit": "AI Cockpit",
  "view.header.toCockpitTitle": "Switch to AI Cockpit tab",
  "view.header.reloadTitle": "Rescan logs",
  "view.header.themeToggleAria": "Toggle theme",
  "view.header.themeToLight": "Switch to light mode",
  "view.header.themeToDark": "Switch to dark mode",

  // Search
  "view.search.openTitle": "Open search",
  "view.search.placeholder": "Search title, content, tag or file...",
  "view.search.dialogAria": "DevLog Search",
  "view.search.inputPlaceholder": "Search DevLogs: title, content, file, tag...",
  "view.search.closeAria": "Close search",
  "view.search.navigate": "Navigate",
  "view.search.gotoCard": "Go to card",
  "view.search.empty": "No matching DevLog entries found.",
  "view.search.dayEntry": "Day {day} #{entry}",

  // Filters
  "view.filters.navAria": "Time, project and tag filters",
  "view.filters.timeAria": "Time range",
  "view.filters.timeLabel": "Time:",
  "view.filters.projectLabel": "Project:",
  "view.filters.tagsLabel": "# Tags",
  "view.filters.tagsToggleTitle": "Toggle tag filter",
  "filters.range.week": "Last 1 Week",
  "filters.range.month": "Last 1 Month",
  "filters.range.year": "Last 1 Year",

  // Metro rail
  "view.metro.aria": "DevLog metro stops",
  "view.metro.stopAria": "{project} Day {day}: {headline}",
  "view.metro.dayShort": "D{day}#{entry}",

  // States
  "view.loading": "Scanning logs...",
  "view.footer.count": "{count} DevLog entries",
  "view.empty.noneTitle": "No DevLog entries yet",
  "view.empty.noneDesc": "New engineering log entries will be listed here once created.",
  "view.empty.filteredDesc": "No DevLog entries match the selected filters.",
  "view.empty.resetFilters": "Clear Filters",
  "view.image.alt": "Image preview",

  // Card
  "card.day": "Day {day}",
  "card.learned": "Lessons Learned",
  "card.learnedTitle": "Engineering lesson persisted via the /learn command",
  "card.verified": "Verified",
  "card.partial": "Partially Verified",
  "card.failed": "Failed",
  "card.unverified": "Unverified",
  "card.openNote": "Open Note",
  "card.openNoteTitle": "Open note inside Obsidian",
  "card.stats.messages": "messages",
  "card.stats.tokens": "tokens",
  "card.stats.commits": "commits",
  "card.stats.files": "files",
  "card.details": "DevLog details and records",
  "card.media.title": "Screenshots & Evidence:",
  "card.media.alt": "Screenshot",
  "card.diffTitle": "+{added} / -{deleted} lines",
  "card.git.title": "Git Changes",
  "card.git.files": "Changed Files ({count})",
  "card.references": "Related Links:",

  // Notices
  "notice.rescanning": "Rescanning DevLog...",
  "notice.scanDone": "Scan complete: {count} DevLog entries.",
  "notice.themeDark": "DevLog: Dark theme applied",
  "notice.themeLight": "DevLog: Light theme applied",
  "notice.noteOpened": "Opened: {name}",
  "notice.fileNotFound": "File not found: {path}",

  // Settings
  "settings.language.name": "Language",
  "settings.language.desc": "Choose the interface language.",
  "settings.language.auto": "Automatic (Obsidian)",
  "settings.language.tr": "Turkish",
  "settings.language.en": "English"
};

let current: Lang = "tr";

export function detectLang(): Lang {
  let code = "";
  try { code = moment.locale() || ""; } catch (e) { console.debug("[devlog][i18n] moment.locale", e); }
  if (!code) {
    try { code = window.localStorage.getItem("language") || ""; } catch (e) { console.debug("[devlog][i18n] localStorage", e); }
  }
  return code.toLowerCase().startsWith("tr") ? "tr" : "en";
}

export function setLangPref(pref: LangPref): void { current = pref === "auto" ? detectLang() : pref; }
export function getLang(): Lang { return current; }

export function t(key: string, vars?: Record<string, string | number>): string {
  const table = current === "en" ? EN : TR;
  const raw = table[key] ?? TR[key] ?? key;
  if (!vars) return raw;
  return raw.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? String(vars[k]) : m));
}
