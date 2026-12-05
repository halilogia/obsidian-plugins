import { readableDate } from "../parsers";
import type { DayGroup, Session } from "../types";

export interface SessionListOptions {
  dayChunk: number;
  renderCard: (parent: HTMLElement, session: Session, showProject: boolean) => void;
}

export function renderStreamView(
  bodyEl: HTMLElement,
  list: Session[],
  { dayChunk, renderCard }: SessionListOptions
): IntersectionObserver {
  const days: DayGroup[] = [];
  for (const s of list) {
    const last = days[days.length - 1];
    if (last && last.date === s.date) last.items.push(s);
    else days.push({ date: s.date, items: [s] });
  }
  const host = bodyEl.createDiv("aic-stream");
  const sentinel = bodyEl.createDiv("aic-sentinel");
  let next = 0;

  const observer = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && more(), {
    root: bodyEl,
    rootMargin: "600px"
  });

  const more = () => {
    for (const day of days.slice(next, next + dayChunk)) {
      const g = host.createDiv("aic-day");
      const h = g.createDiv("aic-day-head");
      h.createSpan({ cls: "aic-day-date", text: readableDate(day.date) });
      h.createSpan({ cls: "aic-day-n", text: String(day.items.length) });
      const grid = g.createDiv("aic-grid");
      for (const s of day.items) renderCard(grid, s, true);
    }
    next += dayChunk;
    if (next >= days.length) {
      observer.disconnect();
      sentinel.remove();
    }
  };

  more();
  if (next < days.length) observer.observe(sentinel);
  return observer;
}

export function renderLanesView(
  bodyEl: HTMLElement,
  list: Session[],
  renderCard: (parent: HTMLElement, session: Session, showProject: boolean) => void
): void {
  const by = new Map<string, Session[]>();
  for (const s of list) {
    if (!by.has(s.project)) by.set(s.project, []);
    by.get(s.project)!.push(s);
  }
  const host = bodyEl.createDiv("aic-lanes");
  [...by.entries()]
    .sort((a, b) => b[1].length - a[1].length)
    .forEach(([project, items]) => {
      const row = host.createDiv("aic-lane");
      const head = row.createDiv("aic-lane-head");
      head.createSpan({ cls: "aic-lane-name", text: project });
      head.createSpan({ cls: "aic-day-n", text: String(items.length) });
      const track = row.createDiv("aic-track");
      for (const s of items) renderCard(track, s, false);
    });
}
