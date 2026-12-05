import type { App } from "obsidian";
import { parseHighlights } from "./parsers";
import type { Highlight, Session } from "./types";

const LOCAL_STORAGE_KEY = "aic-fosforlu-highlights";

export interface HighlightIndex {
  bySession: Map<string, Highlight[]>;
  highlightedSet: Set<string>;
}

export async function loadHighlightsFromVault(app: App, highlightsFile: string): Promise<Highlight[]> {
  const a = app.vault.adapter;
  try {
    if (await a.exists(highlightsFile)) {
      const raw = await a.read(highlightsFile);
      return parseHighlights(raw);
    }
    if (typeof localStorage !== "undefined") {
      const local = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (local) return parseHighlights(local);
    }
  } catch (e) {
    console.warn("[ai-cockpit] highlights okunamadi:", e);
  }
  return [];
}

export async function saveHighlightsToVault(
  app: App,
  highlightsFile: string,
  highlights: Highlight[]
): Promise<void> {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(highlights));
    }
  } catch (e) {
    console.warn("[ai-cockpit] localStorage highlights kaydedilemedi:", e);
  }
  try {
    const a = app.vault.adapter;
    await a.write(highlightsFile, JSON.stringify(highlights, null, 2));
  } catch (e) {
    console.warn("[ai-cockpit] highlights.json kaydedilemedi:", e);
  }
}

export function buildHighlightIndex(highlights: Highlight[]): HighlightIndex {
  const bySession = new Map<string, Highlight[]>();
  const highlightedSet = new Set<string>();

  for (const h of highlights) {
    const keys = [h.session_path, h.rel_path, h.folder].filter(Boolean) as string[];
    for (const rawKey of keys) {
      const normKey = rawKey.replace(/\\/g, "/");
      if (!bySession.has(normKey)) {
        bySession.set(normKey, []);
      }
      bySession.get(normKey)!.push(h);
      highlightedSet.add(normKey);
    }
    const cidMatch = (h.folder || h.session_path || h.rel_path || "").match(/_\[([a-f0-9]{8,})\]/i);
    if (cidMatch) {
      const cidKey = `cid:${cidMatch[1]}`;
      if (!bySession.has(cidKey)) bySession.set(cidKey, []);
      bySession.get(cidKey)!.push(h);
      highlightedSet.add(cidKey);
    }
  }

  return { bySession, highlightedSet };
}

export function getHighlightsForSession(index: HighlightIndex, session: Session): Highlight[] {
  if (!session) return [];
  const direct = index.bySession.get(session.rel_path) || [];
  if (direct.length) return direct;
  const byFolder = index.bySession.get(session.folder) || [];
  if (byFolder.length) return byFolder;
  const cidMatch = (session.folder || session.rel_path || "").match(/_\[([a-f0-9]{8,})\]/i);
  if (cidMatch) {
    return index.bySession.get(`cid:${cidMatch[1]}`) || [];
  }
  return [];
}
