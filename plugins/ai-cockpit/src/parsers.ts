import { METRICS } from "./constants";
import { t } from "./i18n";
import type {
  Session,
  Metric,
  Highlight,
  Heatmap,
  DailyUsage,
  FilterOptions,
  TokenBreakdown
} from "./types";

/* ---------- Saf veri ve ayrıştırma fonksiyonları ---------- */
export function parseSessions(raw: string): Session[] {
  if (!raw) return [];
  let list: Session[] = [];
  const trimmed = raw.trim();
  if (trimmed.startsWith("[")) {
    try {
      list = JSON.parse(trimmed);
    } catch (e) {
      list = [];
    }
  } else {
    const start = raw.indexOf("const SESSIONS = ");
    if (start >= 0) {
      const from = start + "const SESSIONS = ".length;
      let end = raw.indexOf("\n", from);
      if (end < 0) end = raw.length;
      const rawJson = raw.slice(from, end).trim().replace(/;$/, "");
      try {
        list = JSON.parse(rawJson);
      } catch (e) {
        list = [];
      }
    }
  }
  return list
    .map((s) => ({ ...s, hay: `${s.title} ${s.project} ${s.date} ${s.folder}`.toLowerCase() }))
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

export function parseHeatmaps(md: string): Heatmap[] {
  return md.match(/<svg[\s\S]*?<\/svg>/g) || [];
}

export function parseTokenAmount(raw: string): number {
  if (!raw) return 0;
  const cleaned = raw.replace(/[*`]/g, "").trim();
  const m = cleaned.match(/([\d.,]+)\s*([KMB])?/i);
  if (!m) return 0;
  const val = parseFloat(m[1].replace(/,/g, ""));
  if (Number.isNaN(val)) return 0;
  const unit = (m[2] || "").toUpperCase();
  if (unit === "B") return val * 1e9;
  if (unit === "M") return val * 1e6;
  if (unit === "K") return val * 1e3;
  return val;
}

export function parseDailyActivity(md: string): DailyUsage[] {
  if (!md) return [];
  const byDate = new Map<string, DailyUsage>();

  // 1. SVG ısı haritalarındaki <rect class="day"><title>YYYY-MM-DD: ...</title></rect>
  const titleRe = /<title>(\d{4}-\d{2}-\d{2}):\s*([^<]+)<\/title>/g;
  let tm: RegExpExecArray | null;
  while ((tm = titleRe.exec(md)) !== null) {
    const date = tm[1];
    const body = tm[2];
    const pMatch = body.match(/([\d,]+)\s*prompt/i);
    const tMatch = body.match(/([\d.,]+\s*[KMB]?)\s*token/i);
    const prompts = pMatch ? parseInt(pMatch[1].replace(/,/g, ""), 10) || 0 : 0;
    const tokens = tMatch ? parseTokenAmount(tMatch[1]) : 0;
    const prev = byDate.get(date);
    byDate.set(date, {
      date,
      prompts: Math.max(prev?.prompts || 0, prompts),
      tokens: Math.max(prev?.tokens || 0, tokens)
    });
  }

  // 2. "Gün Gün Detaylı Aktivite Dökümü" markdown tablosu (en güncel 40 gün dahil)
  for (const line of md.split("\n")) {
    if (!line.startsWith("|")) continue;
    const cells = line.split("|").map((c) => c.trim());
    if (cells.length < 6) continue;
    const dMatch = cells[1].match(/(\d{4}-\d{2}-\d{2})/);
    if (!dMatch) continue;
    const date = dMatch[1];
    const prompts = parseInt((cells[2] || "").replace(/[*`,]/g, ""), 10) || 0;
    const tokens = parseTokenAmount(cells[5] || "");
    byDate.set(date, { date, prompts, tokens });
  }

  return Array.from(byDate.values()).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

export function parseMetrics(md: string): Metric[] {
  const lines = md.split("\n");
  const out: Metric[] = [];
  for (const [label, short] of METRICS) {
    const row = lines.find((l) => l.includes(`**${label}**`));
    if (!row) continue;
    const cells = row.split("|").map((c) => c.trim());
    const value = (cells[2] || "").replace(/[*`]/g, "").replace(/\s*\(.*\)$/, "").trim();
    if (value) out.push([short, value]);
  }
  return out;
}

export function parseHighlights(raw: string): Highlight[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw.trim());
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

export function findSessionForFile(sessions: Session[], filePath: string): Session | null {
  if (!sessions || !filePath) return null;
  const norm = filePath.replace(/\\/g, "/");
  return (
    sessions.find((s) => {
      const rel = (s.rel_path || "").replace(/\\/g, "/");
      return (rel && norm.startsWith(rel)) || (s.folder && norm.includes(s.folder));
    }) || null
  );
}

export function agentClass(agent: string): string {
  const a = (agent || "").toLowerCase();
  if (a.includes("antigravity")) return "antigravity";
  if (a.includes("claude")) return "claude";
  if (a.includes("codex")) return "codex";
  if (a.includes("opencode")) return "opencode";
  if (a.includes("commandcode") || a.includes("command")) return "commandcode";
  return "other";
}

export function readableDate(d: string): string {
  if (!d || !d.includes("-")) return d || "";
  const [y, m, day] = d.split("-");
  return `${parseInt(day, 10)} ${t(`month.${parseInt(m, 10)}`)} ${y}`;
}

export function sessionCategory(s: Pick<Session, "rel_path">): string {
  const norm = (s.rel_path || "").replace(/\\/g, "/");
  const parts = norm.split("/").filter(Boolean);
  if (!parts.length) return "other";
  if (parts[0] === "projects" && parts[1]) return parts[1];
  return parts[0];
}

export function filterSessions(
  all: Session[],
  { q, agent, category, project, highlightsOnly = false, highlightedSet = null, order = "desc" }: FilterOptions
): Session[] {
  const needle = (q || "").trim().toLowerCase();
  const list = all.filter((s) => {
    if (highlightsOnly) {
      const cidMatch = (s.folder || s.rel_path || "").match(/_\[([a-f0-9]{8,})\]/i);
      const hasHl =
        highlightedSet &&
        (highlightedSet.has(s.rel_path) ||
          highlightedSet.has(s.folder) ||
          (cidMatch && highlightedSet.has(`cid:${cidMatch[1]}`)));
      if (!hasHl) return false;
    }
    if (agent && agent !== "ALL" && s.agent !== agent) return false;
    if (category && category !== "ALL" && sessionCategory(s) !== category) return false;
    if (project && project !== "ALL" && s.project !== project) return false;
    if (needle && !s.hay?.includes(needle)) return false;
    return true;
  });
  if (order === "asc") {
    return list.slice().sort((a, b) => (a.date > b.date ? 1 : a.date < b.date ? -1 : 0));
  }
  return list.slice().sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

export function getAgentPalette(agent: string): string[] {
  const low = (agent || "ALL").toLowerCase();
  if (low === "all") return ["#161b22", "#0e4429", "#006d32", "#26a641", "#39d353"];
  if (low.includes("antigravity")) return ["#161b22", "#1e3a8a", "#1d4ed8", "#3b82f6", "#60a5fa"];
  if (low.includes("claude")) return ["#161b22", "#78350f", "#b45309", "#f59e0b", "#fbbf24"];
  if (low.includes("codex")) return ["#161b22", "#1f2937", "#4b5563", "#9ca3af", "#e5e7eb"];
  if (low.includes("opencode")) return ["#161b22", "#134e4a", "#0f766e", "#14b8a6", "#2dd4bf"];
  return ["#161b22", "#0e4429", "#006d32", "#26a641", "#39d353"];
}

export function parseTokenFromText(txt: string): number {
  const m = txt.match(/\*\*Yakılan Token:\*\*\s*([\d.,]+)\s*([KMB])?/i);
  if (!m) return 0;
  const val = parseFloat(m[1].replace(/,/g, ""));
  if (Number.isNaN(val)) return 0;
  const unit = (m[2] || "").toUpperCase();
  if (unit === "B") return val * 1e9;
  if (unit === "M") return val * 1e6;
  if (unit === "K") return val * 1e3;
  return val;
}

export function parseTokenBreakdownFromText(txt: string): TokenBreakdown {
  if (!txt) return { input: 0, output: 0, cache: 0, total: 0 };
  const burned = parseTokenFromText(txt);
  const inMatch = txt.match(/Girdi:\s*([\d.,]+\s*[KMB]?)/i);
  const outMatch = txt.match(/Çıktı:\s*([\d.,]+\s*[KMB]?)/i);
  const cacheMatch = txt.match(/Önbellek:\s*([\d.,]+\s*[KMB]?)/i);
  const input = inMatch ? parseTokenAmount(inMatch[1]) : 0;
  const output = outMatch ? parseTokenAmount(outMatch[1]) : 0;
  const cache = cacheMatch ? parseTokenAmount(cacheMatch[1]) : 0;
  const baseIo = input + output > 0 ? input + output : burned;
  const total = baseIo + cache;

  const idMatch = txt.match(/\*\*Oturum Kimliği \(ID\):\*\*\s*`?([a-zA-Z0-9_-]{6,})`?/i);
  const msgMatch = txt.match(/\*\*Toplam Mesaj:\*\*\s*([\d.,]+)\s*mesaj(?:\s*\(([\d.,]+)\s*kullanıcı promptu)?/i);
  const modelMatch = txt.match(/\*\*Model:\*\*\s*`?([^`\r\n]+)`?/i);
  const models = modelMatch
    ? modelMatch[1]
        .split(",")
        .map((m) => m.trim())
        .filter(Boolean)
    : undefined;
  const messages = msgMatch ? parseInt(msgMatch[1].replace(/[.,]/g, ""), 10) || undefined : undefined;
  const prompts = msgMatch && msgMatch[2] ? parseInt(msgMatch[2].replace(/[.,]/g, ""), 10) || undefined : undefined;

  return {
    input: input > 0 ? input : burned,
    output,
    cache,
    total,
    messages,
    prompts,
    sessionId: idMatch ? idMatch[1] : undefined,
    models
  };
}

export function normalizeModelName(raw: string): string {
  const s = (raw || "").trim();
  if (!s) return "";
  const lower = s.toLowerCase();
  if (lower.startsWith("gemini-")) {
    // e.g. gemini-3-8-flash-high -> Gemini 3.8 Flash (High)
    // gemini-4-hydrogen-medium -> Gemini 4 Hydrogen (Medium)
    const parts = lower.split("-");
    const out: string[] = ["Gemini"];
    let i = 1;
    if (i < parts.length && /^\d+$/.test(parts[i])) {
      if (i + 1 < parts.length && /^\d+$/.test(parts[i + 1])) {
        out.push(`${parts[i]}.${parts[i + 1]}`);
        i += 2;
      } else {
        out.push(parts[i]);
        i += 1;
      }
    }
    const tiers = new Set(["low", "medium", "high", "minimal", "max"]);
    const tierWords: string[] = [];
    const nameWords: string[] = [];
    for (; i < parts.length; i++) {
      const p = parts[i];
      if (!p) continue;
      if (tiers.has(p)) {
        tierWords.push(p.charAt(0).toUpperCase() + p.slice(1));
      } else {
        nameWords.push(p.charAt(0).toUpperCase() + p.slice(1));
      }
    }
    const base = [...out, ...nameWords].join(" ");
    return tierWords.length ? `${base} (${tierWords.join(" ")})` : base;
  }
  if (lower.startsWith("claude-")) {
    const parts = lower.replace(/-\d{8}$/, "").split("-");
    const out: string[] = [];
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (p === "claude") {
        out.push("Claude");
      } else if (/^\d+$/.test(p) && i + 1 < parts.length && /^\d+$/.test(parts[i + 1])) {
        out.push(`${p}.${parts[i + 1]}`);
        i += 1;
      } else if (/^\d+$/.test(p)) {
        out.push(p);
      } else {
        out.push(p.charAt(0).toUpperCase() + p.slice(1));
      }
    }
    return out.join(" ");
  }
  if (lower.startsWith("gpt-")) {
    const parts = s.split("-");
    const head = parts.length > 1 ? `GPT-${parts[1]}` : "GPT";
    const tail = parts.slice(2).map((p) => (/^[a-z]+$/i.test(p) ? p.charAt(0).toUpperCase() + p.slice(1) : p));
    return [head, ...tail].join(" ");
  }
  if (lower.startsWith("o1") || lower.startsWith("o3") || lower.startsWith("o4")) {
    return s.toUpperCase().replace(/-/g, " ");
  }
  return s;
}

export function formatTokenCount(n: number): string {
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
  return String(Math.round(n));
}

export function shiftIsoDate(iso: string, deltaDays: number): string {
  const [y, m, d] = iso.split("-").map((n) => parseInt(n, 10));
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  return dt.toISOString().slice(0, 10);
}
