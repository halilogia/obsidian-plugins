// DevLog entry sorting, date-range checks, and multi-criteria filtering
import { DevLogEntry, FilterState } from "./types";

export function sortEntries(entries: DevLogEntry[]): DevLogEntry[] {
  return entries.slice().sort((a, b) => {
    const cmp = b.meta.occurredOn.localeCompare(a.meta.occurredOn);
    if (cmp !== 0) return cmp;
    return (b.meta.entryNumber || 0) - (a.meta.entryNumber || 0);
  });
}

export function isWithinTimeRange(occurredOnStr: string, timeRange: string = "all", referenceDate: Date = new Date()): boolean {
  if (!timeRange || timeRange === "all") return true;
  if (!occurredOnStr) return false;

  const d = new Date(occurredOnStr);
  if (isNaN(d.getTime())) return true;

  const ref = new Date(referenceDate);
  ref.setHours(23, 59, 59, 999);
  const diffDays = (ref.getTime() - d.getTime()) / (1000 * 60 * 60 * 24);

  if (diffDays < 0) return true;
  if (timeRange === "week") return diffDays <= 7;
  if (timeRange === "month") return diffDays <= 31;
  if (timeRange === "year") return diffDays <= 366;
  return true;
}

export function filterEntries(
  entries: DevLogEntry[],
  { project = "all", tag = "all", query = "", timeRange = "all", referenceDate = new Date() }: FilterState = {}
): DevLogEntry[] {
  const q = (query || "").trim().toLowerCase();
  return entries.filter((e) => {
    const m = e.meta;
    if (!isWithinTimeRange(m.occurredOn, timeRange, referenceDate)) return false;
    if (project !== "all" && m.project !== project) return false;
    if (tag !== "all" && !m.tags.includes(tag)) return false;
    if (!q) return true;

    const matchHead = m.headline && m.headline.toLowerCase().includes(q);
    const matchSummary = m.summary && m.summary.toLowerCase().includes(q);
    const matchProj = m.project && m.project.toLowerCase().includes(q);
    const matchTags = m.tags && m.tags.some((tagItem) => tagItem.toLowerCase().includes(q));
    const matchFiles = m.git && m.git.files && m.git.files.some((f) => (f.path || "").toLowerCase().includes(q));
    const matchBody = e.rawMarkdown && e.rawMarkdown.toLowerCase().includes(q);
    return matchHead || matchSummary || matchProj || matchTags || matchFiles || matchBody;
  });
}
