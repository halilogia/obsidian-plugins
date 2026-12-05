import { formatTokenCount, getAgentPalette, normalizeModelName, shiftIsoDate } from "./parsers";
import { t } from "./i18n";
import type { ModelUsage, PrismStats, Session, TimeRange, TokenBreakdown } from "./types";

export const PETER_PAN_TOKENS = 63870;

export interface SessionModelEntry {
  model: string;
  calls: number;
  input: number;
  output: number;
  cache: number;
  total: number;
}

export interface SessionModelInfo {
  sessionId: string;
  mtimeMs: number;
  isSwarm?: boolean;
  models: SessionModelEntry[];
}

export interface ComputePrismOptions {
  sessions: Session[];
  breakdownCache: Map<string, TokenBreakdown>;
  modelIndex: Map<string, SessionModelInfo>;
  agent: string;
  category?: string;
  project?: string;
  timeRange: TimeRange;
  today?: string;
}

function getTodayIso(override?: string): string {
  if (override) return override;
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function sessionCategory(s: Pick<Session, "rel_path">): string {
  const norm = (s.rel_path || "").replace(/\\/g, "/");
  const parts = norm.split("/").filter(Boolean);
  if (!parts.length) return "other";
  if (parts[0] === "projects" && parts[1]) return parts[1];
  return parts[0];
}

export function inferModelProvider(model: string): string {
  const m = model.toLowerCase();
  if (m.includes("gemini")) return "Google";
  if (m.includes("claude")) return "Anthropic";
  if (m.includes("gpt") || m.startsWith("o1") || m.startsWith("o3") || m.startsWith("o4")) return "OpenAI";
  return "AI";
}

export function computePrismStats(opts: ComputePrismOptions): PrismStats {
  const { sessions, breakdownCache, modelIndex, agent, category, project, timeRange } = opts;
  const today = getTodayIso(opts.today);
  const minDate =
    timeRange === "7d" ? shiftIsoDate(today, -6) : timeRange === "30d" ? shiftIsoDate(today, -29) : "";

  let sessionCount = 0;
  let totalMessages = 0;
  let totalPrompts = 0;
  let inputTokens = 0;
  let outputTokens = 0;
  let cacheTokens = 0;
  let totalTokens = 0;
  let mainTokens = 0;
  let swarmTokens = 0;

  const dailyTokens = new Map<string, number>();
  const dailyPrompts = new Map<string, number>();
  const dailyMessages = new Map<string, number>();
  const modelAgg = new Map<string, ModelUsage>();
  const modelSessionSets = new Map<string, Set<string>>();
  const seenMainSessionIds = new Set<string>();

  for (const s of sessions) {
    if (agent && agent !== "ALL" && s.agent !== agent) continue;
    if (category && category !== "ALL" && sessionCategory(s) !== category) continue;
    if (project && project !== "ALL" && s.project !== project) continue;
    if (minDate && s.date < minDate) continue;

    sessionCount += 1;
    const bd = breakdownCache.get(s.rel_path);
    const msgs = bd?.messages ?? (s.msg_count || 0);
    const prompts = bd?.prompts ?? Math.max(1, Math.round((s.msg_count || 2) / 2));

    let sIn = bd?.input || 0;
    let sOut = bd?.output || 0;
    let sCache = bd?.cache || 0;
    let sTotal = bd?.total || 0;

    const cid = bd?.sessionId;
    if (cid) seenMainSessionIds.add(cid);

    const mInfo = cid ? modelIndex.get(cid) : undefined;
    if (mInfo && mInfo.models.length > 0) {
      let mIn = 0;
      let mOut = 0;
      let mCache = 0;
      let mTot = 0;
      for (const me of mInfo.models) {
        mIn += me.input;
        mOut += me.output;
        mCache += me.cache;
        mTot += me.total;

        const normName = normalizeModelName(me.model) || me.model;
        let agg = modelAgg.get(normName);
        if (!agg) {
          agg = {
            model: me.model,
            displayName: normName,
            provider: inferModelProvider(me.model),
            calls: 0,
            sessions: 0,
            input: 0,
            output: 0,
            cache: 0,
            total: 0
          };
          modelAgg.set(normName, agg);
          modelSessionSets.set(normName, new Set());
        }
        agg.calls += me.calls;
        agg.input += me.input;
        agg.output += me.output;
        agg.cache += me.cache;
        agg.total += me.total;
        modelSessionSets.get(normName)!.add(s.rel_path);
      }
      // Eğer markdown başlığında cache/token eksikse yerel logdan tamamla
      if (mTot > sTotal) {
        sIn = mIn;
        sOut = mOut;
        sCache = mCache;
        sTotal = mTot;
      }
    } else if (bd?.models && bd.models.length > 0 && sTotal > 0) {
      // Markdown başlığındaki **Model:** bilgisinden model dağılımını besle (Claude Code, Codex vb.)
      const primaryModel = bd.models[0];
      const normName = normalizeModelName(primaryModel) || primaryModel;
      let agg = modelAgg.get(normName);
      if (!agg) {
        agg = {
          model: primaryModel,
          displayName: normName,
          provider: inferModelProvider(primaryModel),
          calls: 0,
          sessions: 0,
          input: 0,
          output: 0,
          cache: 0,
          total: 0
        };
        modelAgg.set(normName, agg);
        modelSessionSets.set(normName, new Set());
      }
      agg.calls += prompts;
      agg.input += sIn;
      agg.output += sOut;
      agg.cache += sCache;
      agg.total += sTotal;
      modelSessionSets.get(normName)!.add(s.rel_path);
    }

    totalMessages += msgs;
    totalPrompts += prompts;
    inputTokens += sIn;
    outputTokens += sOut;
    cacheTokens += sCache;
    totalTokens += sTotal;

    const isSwarmSession = (s.rel_path || "").toLowerCase().includes("/subagents/");
    if (isSwarmSession) {
      swarmTokens += sTotal;
    } else {
      mainTokens += sTotal;
    }

    if (s.date) {
      dailyTokens.set(s.date, (dailyTokens.get(s.date) || 0) + sTotal);
      dailyPrompts.set(s.date, (dailyPrompts.get(s.date) || 0) + prompts);
      dailyMessages.set(s.date, (dailyMessages.get(s.date) || 0) + msgs);
    }
  }

  // Eğer Antigravity veya Tüm ajanlar seçiliyse ve filtre proje/kategori bazlı değilse,
  // yerel swarm (alt ajan) oturumlarının token/model katkılarını da ekle.
  if ((!agent || agent === "ALL" || agent === "Antigravity") && (!category || category === "ALL") && (!project || project === "ALL")) {
    for (const [cid, mInfo] of modelIndex.entries()) {
      if (seenMainSessionIds.has(cid)) continue;
      if (!mInfo.isSwarm) continue;
      for (const me of mInfo.models) {
        swarmTokens += me.total;
        totalTokens += me.total;
        inputTokens += me.input;
        outputTokens += me.output;
        cacheTokens += me.cache;
        const normName = normalizeModelName(me.model) || me.model;
        let agg = modelAgg.get(normName);
        if (!agg) {
          agg = {
            model: me.model,
            displayName: normName,
            provider: inferModelProvider(me.model),
            calls: 0,
            sessions: 0,
            input: 0,
            output: 0,
            cache: 0,
            total: 0
          };
          modelAgg.set(normName, agg);
          modelSessionSets.set(normName, new Set());
        }
        agg.calls += me.calls;
        agg.input += me.input;
        agg.output += me.output;
        agg.cache += me.cache;
        agg.total += me.total;
        modelSessionSets.get(normName)!.add(`swarm:${cid}`);
      }
    }
  }

  for (const [normName, agg] of modelAgg.entries()) {
    agg.sessions = modelSessionSets.get(normName)?.size || 0;
  }

  const models = Array.from(modelAgg.values()).sort((a, b) => b.total - a.total || b.calls - a.calls);
  const activeDays = Array.from(dailyTokens.entries()).filter(([, v]) => v > 0).length ||
    Array.from(dailyPrompts.entries()).filter(([, v]) => v > 0).length;

  const peakDate =
    Array.from(dailyTokens.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ||
    Array.from(dailyPrompts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ||
    "-";

  const cacheDenom = inputTokens + cacheTokens;
  const cacheHitRate = cacheDenom > 0 ? (cacheTokens / cacheDenom) * 100 : null;

  return {
    sessions: sessionCount,
    messages: totalMessages,
    prompts: totalPrompts,
    inputTokens,
    outputTokens,
    cacheTokens,
    totalTokens,
    mainTokens,
    swarmTokens,
    activeDays,
    peakDate,
    cacheHitRate,
    favoriteModel: models[0] || null,
    models,
    dailyTokens,
    dailyPrompts,
    dailyMessages
  };
}

export interface DynamicHeatmapOptions {
  dailyTokens: Map<string, number>;
  dailyPrompts: Map<string, number>;
  mode: "token" | "prompt";
  agent: string;
  weeks?: number;
  today?: string;
}

function getMonthShort(month1Based: number): string {
  const full = t(`month.${month1Based}`);
  return full.slice(0, 3);
}

export function buildDynamicHeatmapSvgString(opts: DynamicHeatmapOptions): string {
  const { dailyTokens, dailyPrompts, mode, agent } = opts;
  const today = getTodayIso(opts.today);
  const weeks = opts.weeks || 52;
  const palette = getAgentPalette(agent);

  // Son haftanın Pazar veya bugünün gününe hizala (Pazartesi=0 .. Pazar=6)
  const [ty, tm, td] = today.split("-").map((n) => parseInt(n, 10));
  const todayDate = new Date(Date.UTC(ty, (tm || 1) - 1, td || 1));
  const jsDay = todayDate.getUTCDay(); // 0=Sun..6=Sat
  const mondayIdx = (jsDay + 6) % 7; // 0=Mon..6=Sun
  const startOffsetDays = (weeks - 1) * 7 + mondayIdx;
  const startDate = shiftIsoDate(today, -startOffsetDays);

  const activeMap = mode === "token" ? dailyTokens : dailyPrompts;
  const cellValues: { date: string; val: number; otherVal: number; col: number; row: number }[] = [];
  let maxVal = 1;

  for (let w = 0; w < weeks; w++) {
    for (let r = 0; r < 7; r++) {
      const idx = w * 7 + r;
      const dStr = shiftIsoDate(startDate, idx);
      if (dStr > today) continue;
      const val = activeMap.get(dStr) || 0;
      const otherVal = (mode === "token" ? dailyPrompts.get(dStr) : dailyTokens.get(dStr)) || 0;
      if (val > maxVal) maxVal = val;
      cellValues.push({ date: dStr, val, otherVal, col: w, row: r });
    }
  }

  const cellSize = 11;
  const gap = 3;
  const step = cellSize + gap;
  const padL = 30;
  const padT = 18;
  const padR = 8;
  const padB = 22;
  const width = padL + weeks * step + padR;
  const height = padT + 7 * step + padB;

  const rects: string[] = [];
  for (const c of cellValues) {
    let lvl = 0;
    if (c.val > 0) {
      const ratio = c.val / maxVal;
      lvl = ratio >= 0.75 ? 4 : ratio >= 0.45 ? 3 : ratio >= 0.15 ? 2 : 1;
    }
    const x = padL + c.col * step;
    const y = padT + c.row * step;
    const label =
      mode === "token"
        ? `${c.date}: ${formatTokenCount(c.val)} token · ${c.otherVal} prompt`
        : `${c.date}: ${c.val} prompt · ${formatTokenCount(c.otherVal)} token`;
    rects.push(
      `<rect class="day" data-date="${c.date}" x="${x}" y="${y}" width="${cellSize}" height="${cellSize}" rx="2.5" ry="2.5" fill="${palette[lvl]}"><title>${label}</title></rect>`
    );
  }

  // Ay etiketleri
  const monthLabels: string[] = [];
  let lastMonth = -1;
  for (let w = 0; w < weeks; w++) {
    const dStr = shiftIsoDate(startDate, w * 7);
    const mNum = parseInt(dStr.slice(5, 7), 10);
    if (mNum !== lastMonth) {
      lastMonth = mNum;
      const x = padL + w * step;
      monthLabels.push(`<text x="${x}" y="11" class="aic-hm-lbl">${getMonthShort(mNum)}</text>`);
    }
  }

  // Gün etiketleri (Pzt, Çar, Cum)
  const dayNames = ["Pzt", "Çar", "Cum"];
  const dayRows = [0, 2, 4];
  const dayLabels = dayRows.map(
    (r, idx) => `<text x="0" y="${padT + r * step + 9}" class="aic-hm-lbl">${dayNames[idx]}</text>`
  );

  // Alt sağ renk skalası (Less ... More)
  const legendY = padT + 7 * step + 8;
  const legendStartX = width - padR - 5 * step - 54;
  const legendItems: string[] = [
    `<text x="${legendStartX}" y="${legendY + 9}" class="aic-hm-lbl">${t("prism.heatmap.less")}</text>`
  ];
  palette.forEach((col, i) => {
    const lx = legendStartX + 24 + i * step;
    legendItems.push(`<rect x="${lx}" y="${legendY}" width="${cellSize}" height="${cellSize}" rx="2.5" ry="2.5" fill="${col}"/>`);
  });
  legendItems.push(
    `<text x="${legendStartX + 24 + 5 * step + 4}" y="${legendY + 9}" class="aic-hm-lbl">${t("prism.heatmap.more")}</text>`
  );

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" class="aic-hm-svg">${monthLabels.join("")}${dayLabels.join("")}${rects.join("")}${legendItems.join("")}</svg>`;
}

/**
 * Antigravity yerel brain/<cid>/.system_generated/logs/transcript_full.jsonl dosyalarını
 * artımlı (mtimeMs önbellekli) tarayarak oturum bazlı model & token dökümü çıkarır.
 */
export async function scanAntigravityTranscriptModels(
  cache: Map<string, SessionModelInfo>,
  knownMainIds: Set<string>,
  onBatch?: () => void
): Promise<void> {
  const req = typeof window !== "undefined" && (window as any).require ? (window as any).require : null;
  if (!req) return;
  let fs: any;
  let path: any;
  let os: any;
  try {
    fs = req("fs");
    path = req("path");
    os = req("os");
  } catch {
    return;
  }

  const brainRoot = path.join(os.homedir(), ".gemini", "antigravity", "brain");
  if (!fs.existsSync(brainRoot)) return;

  let entries: string[] = [];
  try {
    entries = fs.readdirSync(brainRoot);
  } catch {
    return;
  }

  const fsp = fs.promises;
  let changed = false;
  let processed = 0;

  for (const cid of entries) {
    if (!cid || cid.startsWith(".")) continue;
    const logsDir = path.join(brainRoot, cid, ".system_generated", "logs");
    const fullPath = path.join(logsDir, "transcript_full.jsonl");
    const shortPath = path.join(logsDir, "transcript.jsonl");
    const targetPath = fs.existsSync(fullPath) ? fullPath : fs.existsSync(shortPath) ? shortPath : "";
    if (!targetPath) continue;

    try {
      const st = await fsp.stat(targetPath);
      const prev = cache.get(cid);
      if (prev && prev.mtimeMs === st.mtimeMs) continue;

      const raw = await fsp.readFile(targetPath, "utf8");
      const byModel = new Map<string, SessionModelEntry>();
      for (const line of raw.split("\n")) {
        if (!line || !line.includes("PLANNER_RESPONSE")) continue;
        try {
          const obj = JSON.parse(line);
          if (obj.type !== "PLANNER_RESPONSE") continue;
          const model = String(obj.model || obj.model_name || "").trim();
          if (!model) continue;
          const inp = Number(obj.input_tokens) || 0;
          const out = Number(obj.output_tokens) || 0;
          const cac = Number(obj.cache_read_tokens) || 0;
          let cur = byModel.get(model);
          if (!cur) {
            cur = { model, calls: 0, input: 0, output: 0, cache: 0, total: 0 };
            byModel.set(model, cur);
          }
          cur.calls += 1;
          cur.input += inp;
          cur.output += out;
          cur.cache += cac;
          cur.total += inp + out + cac;
        } catch {
          // bozuk satırı atla
        }
      }

      const isSwarm = knownMainIds.size > 0 && !knownMainIds.has(cid);
      cache.set(cid, {
        sessionId: cid,
        mtimeMs: st.mtimeMs,
        isSwarm,
        models: Array.from(byModel.values())
      });
      changed = true;
      processed += 1;
      if (processed % 25 === 0) {
        if (onBatch) onBatch();
        await new Promise((r) => setTimeout(r, 0));
      }
    } catch {
      // okuma hatasını atla
    }
  }

  if (changed && onBatch) onBatch();
}

function collectJsonlFiles(fs: any, path: any, dir: string, out: string[]): void {
  if (!fs.existsSync(dir)) return;
  let items: string[] = [];
  try {
    items = fs.readdirSync(dir);
  } catch {
    return;
  }
  for (const name of items) {
    const full = path.join(dir, name);
    try {
      const st = fs.statSync(full);
      if (st.isDirectory()) collectJsonlFiles(fs, path, full, out);
      else if (name.endsWith(".jsonl")) out.push(full);
    } catch {
      // atla
    }
  }
}

/**
 * Claude Code (~/.claude/projects) ve Codex (~/.codex/sessions) yerel JSONL dosyalarından
 * oturum bazlı model ve token dökümünü artımlı (mtimeMs önbellekli) olarak tarar.
 */
export async function scanClaudeAndCodexModels(
  cache: Map<string, SessionModelInfo>,
  onBatch?: () => void
): Promise<void> {
  const req = typeof window !== "undefined" && (window as any).require ? (window as any).require : null;
  if (!req) return;
  let fs: any;
  let path: any;
  let os: any;
  try {
    fs = req("fs");
    path = req("path");
    os = req("os");
  } catch {
    return;
  }

  const fsp = fs.promises;
  const claudeRoot = path.join(os.homedir(), ".claude", "projects");
  const codexRoot = path.join(os.homedir(), ".codex", "sessions");
  const claudeFiles: string[] = [];
  const codexFiles: string[] = [];
  collectJsonlFiles(fs, path, claudeRoot, claudeFiles);
  collectJsonlFiles(fs, path, codexRoot, codexFiles);

  let changed = false;
  let processed = 0;

  for (const fp of claudeFiles) {
    const cid = path.basename(fp, ".jsonl");
    if (!cid || cid.startsWith("agent-")) continue;
    try {
      const st = await fsp.stat(fp);
      const prev = cache.get(cid);
      if (prev && prev.mtimeMs === st.mtimeMs) continue;

      const raw = await fsp.readFile(fp, "utf8");
      const byModel = new Map<string, SessionModelEntry>();
      for (const line of raw.split("\n")) {
        if (!line || !line.includes('"model"')) continue;
        try {
          const obj = JSON.parse(line);
          const msg = obj.message;
          if (!msg || typeof msg !== "object") continue;
          const model = String(msg.model || "").trim();
          if (!model) continue;
          const u = msg.usage || {};
          const inp = Number(u.input_tokens) || 0;
          const out = Number(u.output_tokens) || 0;
          const cac = Number(u.cache_read_input_tokens) || 0;
          let cur = byModel.get(model);
          if (!cur) {
            cur = { model, calls: 0, input: 0, output: 0, cache: 0, total: 0 };
            byModel.set(model, cur);
          }
          cur.calls += 1;
          cur.input += inp;
          cur.output += out;
          cur.cache += cac;
          cur.total += inp + out + cac;
        } catch {
          // atla
        }
      }
      if (byModel.size > 0) {
        cache.set(cid, {
          sessionId: cid,
          mtimeMs: st.mtimeMs,
          isSwarm: false,
          models: Array.from(byModel.values())
        });
        changed = true;
      }
      processed += 1;
      if (processed % 30 === 0) {
        if (onBatch) onBatch();
        await new Promise((r) => setTimeout(r, 0));
      }
    } catch {
      // atla
    }
  }

  for (const fp of codexFiles) {
    const mUuid = path.basename(fp, ".jsonl").match(/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i);
    const fallbackCid = mUuid ? mUuid[1] : path.basename(fp, ".jsonl");
    try {
      const st = await fsp.stat(fp);
      const prev = cache.get(fallbackCid);
      if (prev && prev.mtimeMs === st.mtimeMs) continue;

      const raw = await fsp.readFile(fp, "utf8");
      let cid = fallbackCid;
      let currentModel = "";
      let latestUsage = { input: 0, output: 0, cache: 0, total: 0 };
      let calls = 0;

      for (const line of raw.split("\n")) {
        if (!line) continue;
        try {
          const obj = JSON.parse(line);
          const t = obj.type;
          const p = obj.payload;
          if (t === "session_meta" && p && typeof p === "object") {
            if (p.id) cid = String(p.id);
            if (p.model) currentModel = String(p.model).trim();
          } else if (t === "turn_context" && p && typeof p === "object" && p.model) {
            currentModel = String(p.model).trim();
          } else if (t === "event_msg" && p && p.type === "token_count") {
            const tu = p.info?.total_token_usage;
            if (tu) {
              const inp = Number(tu.input_tokens) || 0;
              const out = Number(tu.output_tokens) || 0;
              const cac = Number(tu.cached_input_tokens) || 0;
              latestUsage = { input: inp, output: out, cache: cac, total: inp + out + cac };
            }
          } else if (t === "token_usage_record" && p?.usage) {
            const u = p.usage;
            const inp = Number(u.input_tokens) || 0;
            const out = Number(u.output_tokens) || 0;
            const cac = Number(u.cached_input_tokens) || 0;
            latestUsage.input += inp;
            latestUsage.output += out;
            latestUsage.cache += cac;
            latestUsage.total += inp + out + cac;
          } else if (t === "response_item" && p?.role === "assistant") {
            calls += 1;
          }
        } catch {
          // atla
        }
      }

      if (currentModel) {
        cache.set(cid, {
          sessionId: cid,
          mtimeMs: st.mtimeMs,
          isSwarm: false,
          models: [
            {
              model: currentModel,
              calls: Math.max(1, calls),
              input: latestUsage.input,
              output: latestUsage.output,
              cache: latestUsage.cache,
              total: latestUsage.total
            }
          ]
        });
        changed = true;
      }
      processed += 1;
      if (processed % 25 === 0) {
        if (onBatch) onBatch();
        await new Promise((r) => setTimeout(r, 0));
      }
    } catch {
      // atla
    }
  }

  if (changed && onBatch) onBatch();
}
