import { requestUrl } from "obsidian";
import { t } from "./i18n";
import type { ProviderQuota, QuotaProviderId, QuotaWindow, RememberedQuotaAccount } from "./types";

function nodeReq<T = any>(mod: string): T {
  const req = typeof window !== "undefined" && (window as any).require ? (window as any).require : require;
  return req(mod);
}

const CACHE_TTL_MS = 10 * 60 * 1000; // 10 dakika (HTTP kotalar için)
const AGY_CACHE_TTL_MS = 30 * 60 * 1000; // 30 dakika (agy.EXE process açılışını en aza indirmek için)
let cachedQuotas: ProviderQuota[] = [];
let lastFetchAt = 0;
let lastAgyFetchAt = 0;
let inFlightQuotas: Promise<ProviderQuota[]> | null = null;
let quotaMemoryDir: string | null = null;
let quotaMemory: Record<string, RememberedQuotaAccount> | null = null;

const PROVIDER_ORDER: Record<QuotaProviderId, number> = {
  claude: 0,
  codex: 1,
  antigravity: 2
};

export function setQuotaMemoryDir(dir: string): void {
  if (dir && dir !== quotaMemoryDir) {
    quotaMemoryDir = dir;
    quotaMemory = null; // Reload from new dir on next access
  }
}

function getQuotaMemoryPath(): string {
  const os = nodeReq<typeof import("os")>("os");
  const path = nodeReq<typeof import("path")>("path");
  if (quotaMemoryDir) {
    return path.join(quotaMemoryDir, "quota_memory.json");
  }
  return path.join(os.homedir(), ".ai-cockpit-quota-memory.json");
}

function loadQuotaMemory(): Record<string, RememberedQuotaAccount> {
  if (quotaMemory) return quotaMemory;
  const data = readJsonSafe(getQuotaMemoryPath());
  if (data && typeof data === "object" && data.accounts && typeof data.accounts === "object") {
    const accounts = data.accounts as Record<string, RememberedQuotaAccount>;
    for (const acc of Object.values(accounts)) {
      if (acc.id === "antigravity" && acc.mode !== "remaining" && Array.isArray(acc.windows)) {
        acc.mode = "remaining";
        acc.windows = acc.windows.map((w) => ({ ...w, usedPercent: clampPct(100 - w.usedPercent) }));
      }
    }
    quotaMemory = accounts;
  } else {
    quotaMemory = {};
  }
  return quotaMemory;
}

function saveQuotaMemory(): void {
  if (!quotaMemory) return;
  try {
    const fs = nodeReq<typeof import("fs")>("fs");
    const path = nodeReq<typeof import("path")>("path");
    const filePath = getQuotaMemoryPath();
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify({ version: 1, accounts: quotaMemory }, null, 2), "utf8");
  } catch {
    // Disk yazılamazsa sessizce yoksay
  }
}

export function forgetQuotaMemory(memoryKey: string): ProviderQuota[] {
  const mem = loadQuotaMemory();
  delete mem[memoryKey];
  saveQuotaMemory();
  cachedQuotas = cachedQuotas.filter((q) => q.memoryKey !== memoryKey);
  saveDiskQuotaCache();
  return cachedQuotas;
}

function getQuotaCachePath(): string {
  const os = nodeReq<typeof import("os")>("os");
  const path = nodeReq<typeof import("path")>("path");
  return path.join(os.tmpdir(), "ai-cockpit-quotas-cache.json");
}

function loadDiskQuotaCache(): void {
  if (cachedQuotas.length) return;
  const data = readJsonSafe(getQuotaCachePath());
  if (data && data.v === 4 && Array.isArray(data.quotas) && typeof data.lastFetchAt === "number") {
    cachedQuotas = data.quotas;
    lastFetchAt = data.lastFetchAt;
    lastAgyFetchAt = typeof data.lastAgyFetchAt === "number" ? data.lastAgyFetchAt : data.lastFetchAt;
  }
}

function saveDiskQuotaCache(): void {
  try {
    const fs = nodeReq<typeof import("fs")>("fs");
    fs.writeFileSync(
      getQuotaCachePath(),
      JSON.stringify({ v: 4, lastFetchAt, lastAgyFetchAt, quotas: cachedQuotas }),
      "utf8"
    );
  } catch {
    // Disk önbelleği yazılamazsa sessizce yoksay
  }
}

function readJsonSafe(filePath: string): any | null {
  try {
    const fs = nodeReq<typeof import("fs")>("fs");
    if (!fs.existsSync(filePath)) return null;
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return null;
  }
}

async function httpJson(
  url: string,
  options: { method?: string; headers?: Record<string, string>; body?: string }
): Promise<{ status: number; data: any }> {
  if (typeof requestUrl === "function") {
    const res = await requestUrl({
      url,
      method: options.method || "GET",
      headers: options.headers,
      body: options.body,
      throw: false
    });
    let data: any = null;
    try {
      data = res.json ?? (res.text ? JSON.parse(res.text) : null);
    } catch {
      data = null;
    }
    return { status: res.status, data };
  }
  const res = await fetch(url, {
    method: options.method || "GET",
    headers: options.headers,
    body: options.body
  });
  let data: any = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

function clampPct(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(100, Math.round(n)));
}

function formatWindowDuration(seconds?: number): string {
  if (!seconds || !Number.isFinite(seconds)) return "5s";
  const hours = Math.round(seconds / 3600);
  if (hours >= 24) return `${Math.round(hours / 24)}g`;
  return `${hours}s`;
}

export function isWindowResetElapsed(isoOrEpoch?: string | number, nowMs = Date.now()): boolean {
  if (!isoOrEpoch) return false;
  const targetMs =
    typeof isoOrEpoch === "number"
      ? (isoOrEpoch < 1e12 ? isoOrEpoch * 1000 : isoOrEpoch)
      : Date.parse(isoOrEpoch);
  if (Number.isNaN(targetMs)) return false;
  return targetMs <= nowMs;
}

export function formatRelativeTime(epochMs: number, nowMs = Date.now()): string {
  const diffMs = Math.max(0, nowMs - epochMs);
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return t("quotas.time.justNow");
  if (mins < 60) return t("quotas.time.minsAgo", { n: mins });
  const hours = Math.floor(mins / 60);
  if (hours < 24) return t("quotas.time.hoursAgo", { n: hours });
  const days = Math.floor(hours / 24);
  return t("quotas.time.daysAgo", { n: days });
}

function decodeJwtPayload(token?: string): Record<string, any> | null {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length < 2) return null;
  try {
    const b64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(Buffer.from(b64, "base64").toString("utf8"));
  } catch {
    return null;
  }
}

function readWindowsAgyCredentialEmail(): Promise<string | null> {
  if (typeof process === "undefined" || process.platform !== "win32") return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const { execFile } = nodeReq<typeof import("child_process")>("child_process");
      const psScript = [
        "Add-Type -TypeDefinition '",
        "using System;",
        "using System.Runtime.InteropServices;",
        "using System.Text;",
        "public class AgyCred {",
        "  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]",
        "  public struct CRED {",
        "    public int Flags; public int Type; public string TargetName; public string Comment;",
        "    public long LastWritten; public int BlobSize; public IntPtr Blob;",
        "    public int Persist; public int AttrCount; public IntPtr Attrs;",
        "    public string TargetAlias; public string UserName;",
        "  }",
        "  [DllImport(\"advapi32.dll\", EntryPoint = \"CredReadW\", CharSet = CharSet.Unicode, SetLastError = true)]",
        "  public static extern bool CredRead(string target, int type, int flags, out IntPtr ptr);",
        "  [DllImport(\"advapi32.dll\")] public static extern void CredFree(IntPtr ptr);",
        "  public static string Read(string target) {",
        "    IntPtr ptr;",
        "    if (!CredRead(target, 1, 0, out ptr)) return null;",
        "    try {",
        "      var c = (CRED)Marshal.PtrToStructure(ptr, typeof(CRED));",
        "      byte[] b = new byte[c.BlobSize];",
        "      Marshal.Copy(c.Blob, b, 0, c.BlobSize);",
        "      return Encoding.UTF8.GetString(b);",
        "    } finally { CredFree(ptr); }",
        "  }",
        "}'",
        "$raw = [AgyCred]::Read('gemini:antigravity')",
        "if ($raw) { $o = $raw | ConvertFrom-Json; if ($o.id_token_email) { Write-Output $o.id_token_email } }"
      ].join("\n");
      const b64 = Buffer.from(psScript, "utf16le").toString("base64");
      execFile(
        "powershell.exe",
        ["-NoProfile", "-NonInteractive", "-EncodedCommand", b64],
        { windowsHide: true, timeout: 5000 },
        (err, stdout) => {
          if (err) {
            resolve(null);
            return;
          }
          const email = (stdout || "").trim().match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/)?.[0];
          resolve(email || null);
        }
      );
    } catch {
      resolve(null);
    }
  });
}

async function detectAntigravityIdentity(): Promise<{ accountId?: string; accountLabel?: string }> {
  const credEmail = await readWindowsAgyCredentialEmail();
  if (credEmail) {
    return { accountId: credEmail.toLowerCase(), accountLabel: credEmail };
  }
  try {
    const fs = nodeReq<typeof import("fs")>("fs");
    const os = nodeReq<typeof import("os")>("os");
    const path = nodeReq<typeof import("path")>("path");
    const appData = process.env.APPDATA || path.join(os.homedir(), "AppData", "Roaming");
    const candidates = [
      path.join(appData, "Antigravity", "User", "globalStorage", "state.vscdb"),
      path.join(os.homedir(), "Library", "Application Support", "Antigravity", "User", "globalStorage", "state.vscdb"),
      path.join(os.homedir(), ".config", "Antigravity", "User", "globalStorage", "state.vscdb")
    ];
    for (const dbPath of candidates) {
      if (!fs.existsSync(dbPath)) continue;
      const buf = fs.readFileSync(dbPath);
      const b64Marker = Buffer.from("CoEvChV1c2VyU3RhdHVzU2VudGluZWxLZXk");
      let idx = buf.indexOf(b64Marker);
      let slice = "";
      if (idx !== -1) {
        slice = buf.subarray(idx, idx + 4096).toString("latin1");
      } else {
        idx = buf.indexOf(Buffer.from("userStatusSentinelKey"));
        if (idx !== -1) slice = buf.subarray(Math.max(0, idx - 64), idx + 4096).toString("latin1");
      }
      if (!slice) continue;
      for (const m of slice.match(/[A-Za-z0-9+/=]{24,}/g) || []) {
        try {
          const dec = Buffer.from(m, "base64").toString("utf8");
          const em = dec.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
          if (em) return { accountId: em[0].toLowerCase(), accountLabel: em[0] };
          for (const m2 of dec.match(/[A-Za-z0-9+/=]{16,}/g) || []) {
            const dec2 = Buffer.from(m2, "base64").toString("utf8");
            const em2 = dec2.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
            if (em2) return { accountId: em2[0].toLowerCase(), accountLabel: em2[0] };
          }
        } catch {
          // ignore invalid base64 chunk
        }
      }
    }
  } catch {
    // ignore state.vscdb read errors
  }
  return {};
}

export function formatResetCountdown(isoOrEpoch?: string | number): string {
  if (!isoOrEpoch) return "";
  const targetMs =
    typeof isoOrEpoch === "number"
      ? (isoOrEpoch < 1e12 ? isoOrEpoch * 1000 : isoOrEpoch)
      : Date.parse(isoOrEpoch);
  if (Number.isNaN(targetMs)) return "";
  const diffMs = targetMs - Date.now();
  if (diffMs <= 0) return "";
  const mins = Math.floor(diffMs / 60000);
  if (mins < 60) return `${mins} dk`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} sa ${mins % 60} dk`;
  const days = Math.floor(hours / 24);
  return `${days} gün ${hours % 24} sa`;
}

const CLAUDE_OAUTH_CLIENT_ID = "9d1c250a-e61b-44d9-88ed-5944d1962f5e";

async function refreshClaudeOAuthToken(credPath: string, cred: any): Promise<string | null> {
  const refreshToken = cred?.claudeAiOauth?.refreshToken;
  if (!refreshToken) return null;
  try {
    const { status, data } = await httpJson("https://platform.claude.com/v1/oauth/token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        grant_type: "refresh_token",
        refresh_token: refreshToken,
        client_id: CLAUDE_OAUTH_CLIENT_ID
      })
    });
    if (status !== 200 || !data?.access_token) return null;
    cred.claudeAiOauth.accessToken = data.access_token;
    if (data.refresh_token) cred.claudeAiOauth.refreshToken = data.refresh_token;
    if (typeof data.expires_in === "number") {
      cred.claudeAiOauth.expiresAt = Date.now() + data.expires_in * 1000;
    }
    const fs = nodeReq<typeof import("fs")>("fs");
    fs.writeFileSync(credPath, JSON.stringify(cred), "utf8");
    return data.access_token;
  } catch {
    return null;
  }
}

/* ---------- 1. Claude Code (statusLine cache + OAuth) ---------- */
async function fetchClaudeQuota(): Promise<ProviderQuota> {
  const now = Date.now();
  const os = nodeReq<typeof import("os")>("os");
  const path = nodeReq<typeof import("path")>("path");
  const claudeJson = readJsonSafe(path.join(os.homedir(), ".claude.json"));
  const credPath = path.join(os.homedir(), ".claude", ".credentials.json");
  const cred = readJsonSafe(credPath);
  const oauth = cred?.claudeAiOauth;
  const oauthAcc = claudeJson?.oauthAccount;
  const accountId: string | undefined = oauth?.accountUuid || oauthAcc?.accountUuid || oauthAcc?.emailAddress;
  const accountLabel: string | undefined = oauthAcc?.emailAddress || oauthAcc?.displayName || undefined;

  const base: ProviderQuota = {
    id: "claude",
    accountId,
    memoryKey: accountId ? `claude:${accountId}` : undefined,
    name: "Claude Code",
    accountLabel,
    status: "missing",
    isActive: true,
    windows: [],
    updatedAt: now
  };

  const statusFile = path.join(os.homedir(), ".claude", "cockpit_status.json");
  const statusJson = readJsonSafe(statusFile);
  if (statusJson?.rate_limits && statusJson?.updated_at && now - statusJson.updated_at < CACHE_TTL_MS) {
    const rl = statusJson.rate_limits;
    const windows: QuotaWindow[] = [];
    if (rl.five_hour) {
      windows.push({
        label: "5s",
        usedPercent: clampPct(rl.five_hour.used_percentage ?? 0),
        resetsAt: rl.five_hour.resets_at ? new Date(rl.five_hour.resets_at * 1000).toISOString() : undefined
      });
    }
    if (rl.seven_day) {
      windows.push({
        label: "7g",
        usedPercent: clampPct(rl.seven_day.used_percentage ?? 0),
        resetsAt: rl.seven_day.resets_at ? new Date(rl.seven_day.resets_at * 1000).toISOString() : undefined
      });
    }
    if (windows.length) {
      return { ...base, status: "ok", plan: statusJson.plan || "Claude", windows };
    }
  }

  if (!oauth?.accessToken) return base;

  base.plan = oauth.subscriptionType
    ? oauth.subscriptionType.charAt(0).toUpperCase() + oauth.subscriptionType.slice(1)
    : undefined;

  try {
    let token: string = oauth.accessToken;
    if (typeof oauth.expiresAt === "number" && oauth.expiresAt <= now + 60_000) {
      const refreshed = await refreshClaudeOAuthToken(credPath, cred);
      if (refreshed) token = refreshed;
    }

    const fetchUsage = (tok: string) =>
      httpJson("https://api.anthropic.com/api/oauth/usage", {
        headers: {
          Authorization: `Bearer ${tok}`,
          "anthropic-beta": "oauth-2025-04-20",
          "User-Agent": "claude-code/2.1.0"
        }
      });

    let { status, data } = await fetchUsage(token);
    if (status === 401 && oauth.refreshToken) {
      const refreshed = await refreshClaudeOAuthToken(credPath, cred);
      if (refreshed) {
        ({ status, data } = await fetchUsage(refreshed));
      }
    }
    if (status !== 200 || !data) {
      return { ...base, status: "error", error: `HTTP ${status}` };
    }
    const windows: QuotaWindow[] = [];
    if (data.five_hour) {
      windows.push({
        label: "5s",
        usedPercent: clampPct(data.five_hour.utilization ?? 0),
        resetsAt: data.five_hour.resets_at
      });
    }
    if (data.seven_day) {
      windows.push({
        label: "7g",
        usedPercent: clampPct(data.seven_day.utilization ?? 0),
        resetsAt: data.seven_day.resets_at
      });
    }
    return { ...base, status: "ok", windows };
  } catch (e: any) {
    return { ...base, status: "error", error: e?.message || "Hata" };
  }
}

/* ---------- 2. ChatGPT / Codex (~/.codex/auth.json -> wham/usage) ---------- */
async function fetchCodexQuota(): Promise<ProviderQuota> {
  const now = Date.now();
  const os = nodeReq<typeof import("os")>("os");
  const path = nodeReq<typeof import("path")>("path");
  const auth = readJsonSafe(path.join(os.homedir(), ".codex", "auth.json"));
  const idClaims = decodeJwtPayload(auth?.tokens?.id_token);
  const accountId: string | undefined = auth?.tokens?.account_id || idClaims?.sub || idClaims?.email;
  const accountLabel: string | undefined = idClaims?.email || idClaims?.name || undefined;

  const base: ProviderQuota = {
    id: "codex",
    accountId,
    memoryKey: accountId ? `codex:${accountId}` : undefined,
    name: "ChatGPT (Codex)",
    accountLabel,
    status: "missing",
    isActive: true,
    windows: [],
    updatedAt: now
  };

  const tok = auth?.tokens?.access_token;
  if (!tok) return base;

  const headers: Record<string, string> = {
    Authorization: `Bearer ${tok}`
  };
  if (auth?.tokens?.account_id) {
    headers["ChatGPT-Account-Id"] = auth.tokens.account_id;
  }

  try {
    const { status, data } = await httpJson("https://chatgpt.com/backend-api/wham/usage", { headers });
    if (status !== 200 || !data) {
      return { ...base, status: "error", error: `HTTP ${status}` };
    }
    const windows: QuotaWindow[] = [];
    const pw = data.rate_limit?.primary_window;
    const sw = data.rate_limit?.secondary_window;
    if (pw) {
      windows.push({
        label: formatWindowDuration(pw.limit_window_seconds),
        usedPercent: clampPct(pw.used_percent ?? 0),
        resetsAt: pw.reset_at ? new Date(pw.reset_at * 1000).toISOString() : undefined
      });
    }
    if (sw) {
      windows.push({
        label: formatWindowDuration(sw.limit_window_seconds),
        usedPercent: clampPct(sw.used_percent ?? 0),
        resetsAt: sw.reset_at ? new Date(sw.reset_at * 1000).toISOString() : undefined
      });
    }
    const plan = data.plan_type
      ? String(data.plan_type).charAt(0).toUpperCase() + String(data.plan_type).slice(1)
      : undefined;
    return { ...base, status: "ok", plan, windows };
  } catch (e: any) {
    return { ...base, status: "error", error: e?.message || "Hata" };
  }
}

/* ---------- 3. Antigravity (agy CLI: agy -p "/quota") ---------- */
export function parseAgyQuotaOutput(raw: string): QuotaWindow[] {
  const windows: QuotaWindow[] = [];
  for (const line of raw.split(/\r?\n/)) {
    const parts = line.split("\t").map((p) => p.trim());
    if (parts.length < 3) continue;
    const [group, metric, pctStr, resetStr] = parts;
    const remMatch = pctStr.match(/(\d+(?:\.\d+)?)\s*%/);
    if (!remMatch) continue;
    const remaining = parseFloat(remMatch[1]);
    const usedPercent = clampPct(remaining);

    const shortGroup = /claude|gpt/i.test(group) ? "Claude/GPT" : "Gemini";
    const shortMetric = /five hour/i.test(metric) ? "5s" : /weekly/i.test(metric) ? "7g" : metric;
    const resetsAt =
      resetStr && !resetStr.startsWith("1970-01-01") ? resetStr : undefined;

    windows.push({
      label: `${shortGroup} ${shortMetric}`,
      usedPercent,
      resetsAt
    });
  }
  return windows;
}

function resolveAgyExecutable(): string {
  const fs = nodeReq<typeof import("fs")>("fs");
  const os = nodeReq<typeof import("os")>("os");
  const path = nodeReq<typeof import("path")>("path");
  const localApp = process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local");
  const winExe = path.join(localApp, "agy", "bin", "agy.EXE");
  if (fs.existsSync(winExe)) return winExe;
  return "agy";
}

async function fetchAntigravityQuota(): Promise<ProviderQuota> {
  const now = Date.now();
  const agyId = await detectAntigravityIdentity();
  const base: ProviderQuota = {
    id: "antigravity",
    accountId: agyId.accountId,
    memoryKey: agyId.accountId ? `antigravity:${agyId.accountId}` : undefined,
    name: "Antigravity (Google)",
    accountLabel: agyId.accountLabel,
    mode: "remaining",
    status: "missing",
    isActive: true,
    windows: [],
    updatedAt: now
  };

  const exe = resolveAgyExecutable();
  const { execFile } = nodeReq<typeof import("child_process")>("child_process");
  return new Promise((resolve) => {
    execFile(
      exe,
      ["usage"],
      { timeout: 16000, windowsHide: true },
      (err, stdout, stderr) => {
        const out = `${stdout || ""}\n${stderr || ""}`;
        const windows = parseAgyQuotaOutput(out);
        if (windows.length) {
          resolve({
            ...base,
            status: "ok",
            plan: "Google AI Pro",
            windows
          });
          return;
        }
        if (err && (err as any).code === "ENOENT") {
          resolve(base);
          return;
        }
        resolve({
          ...base,
          status: "error",
          error: err?.message || "agy /quota okunamadı"
        });
      }
    );
  });
}

export function mergeWithQuotaMemory(
  liveResults: ProviderQuota[],
  memoryMap: Record<string, RememberedQuotaAccount>
): ProviderQuota[] {
  const activeKeys = new Set<string>();
  const mergedActive: ProviderQuota[] = [];

  for (const res of liveResults) {
    const key = res.memoryKey || (res.accountId ? `${res.id}:${res.accountId}` : undefined);
    if (key) activeKeys.add(key);

    if (res.status === "ok" && res.windows.length && key) {
      memoryMap[key] = {
        key,
        id: res.id,
        accountId: res.accountId || key,
        accountLabel: res.accountLabel,
        name: res.name,
        plan: res.plan,
        mode: res.mode,
        windows: res.windows,
        updatedAt: res.updatedAt
      };
      mergedActive.push({ ...res, memoryKey: key, isActive: true });
      continue;
    }

    if (res.status !== "ok" && key && memoryMap[key]?.windows?.length) {
      const mem = memoryMap[key];
      mergedActive.push({
        id: mem.id,
        accountId: mem.accountId,
        memoryKey: key,
        name: mem.name,
        accountLabel: res.accountLabel || mem.accountLabel,
        plan: res.plan || mem.plan,
        mode: res.mode || mem.mode,
        status: "cached",
        isActive: true,
        isMemory: true,
        error: res.error,
        windows: mem.windows,
        updatedAt: mem.updatedAt
      });
      continue;
    }

    mergedActive.push({ ...res, memoryKey: key, isActive: true });
  }

  const rememberedInactive: ProviderQuota[] = Object.values(memoryMap)
    .filter((entry) => !activeKeys.has(entry.key) && entry.windows?.length)
    .sort((a, b) => {
      const po = (PROVIDER_ORDER[a.id] ?? 9) - (PROVIDER_ORDER[b.id] ?? 9);
      return po !== 0 ? po : b.updatedAt - a.updatedAt;
    })
    .map((entry) => ({
      id: entry.id,
      accountId: entry.accountId,
      memoryKey: entry.key,
      name: entry.name,
      accountLabel: entry.accountLabel,
      plan: entry.plan,
      mode: entry.mode,
      status: "cached" as const,
      isActive: false,
      isMemory: true,
      windows: entry.windows,
      updatedAt: entry.updatedAt
    }));

  return [...mergedActive, ...rememberedInactive];
}

export async function getAllQuotas(force = false): Promise<ProviderQuota[]> {
  loadDiskQuotaCache();
  const now = Date.now();
  if (!force && cachedQuotas.length && now - lastFetchAt < CACHE_TTL_MS) {
    return cachedQuotas;
  }
  if (inFlightQuotas) {
    return inFlightQuotas;
  }

  inFlightQuotas = (async () => {
    const prevAgy = cachedQuotas.find((q) => q.id === "antigravity" && q.isActive !== false);
    const currentAgyId = (await detectAntigravityIdentity()).accountId;
    const agyAccountChanged = Boolean(currentAgyId && prevAgy?.accountId && currentAgyId !== prevAgy.accountId);
    const shouldFetchAgy =
      force || agyAccountChanged || !prevAgy || prevAgy.status !== "ok" || now - lastAgyFetchAt >= AGY_CACHE_TTL_MS;

    const agyPromise = shouldFetchAgy
      ? fetchAntigravityQuota().then((res) => {
          if (res.status === "ok") {
            lastAgyFetchAt = Date.now();
            return res;
          }
          if (prevAgy && prevAgy.status === "ok" && (!res.memoryKey || prevAgy.memoryKey === res.memoryKey)) {
            return { ...prevAgy, status: "cached" as const, isActive: true };
          }
          return res;
        })
      : Promise.resolve(prevAgy!);

    const liveResults = await Promise.all([
      fetchClaudeQuota(),
      fetchCodexQuota(),
      agyPromise
    ]);
    const mem = loadQuotaMemory();
    const results = mergeWithQuotaMemory(liveResults, mem);
    saveQuotaMemory();

    cachedQuotas = results;
    lastFetchAt = Date.now();
    saveDiskQuotaCache();
    return results;
  })().finally(() => {
    inFlightQuotas = null;
  });

  return inFlightQuotas;
}
