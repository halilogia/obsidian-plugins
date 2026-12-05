import { App, Notice, requestUrl } from "obsidian";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { spawn } from "child_process";
import type { AICockpitSettings, MemoryProviderId, Session } from "./types";
import { getSessionChatContent } from "./devlog_bridge";

export async function requestJson(
  url: string,
  options: { method?: "GET" | "POST"; headers?: Record<string, string>; body?: string } = {}
): Promise<any> {
  const tryOnce = async (targetUrl: string) => {
    const res = await requestUrl({
      url: targetUrl,
      method: options.method || "GET",
      headers: options.headers,
      body: options.body,
      throw: false
    });
    if (res.status < 200 || res.status >= 300) {
      throw new Error(`HTTP ${res.status}: ${res.text || ""}`.trim());
    }
    return res.json ?? JSON.parse(res.text || "{}");
  };

  try {
    return await tryOnce(url);
  } catch (err) {
    if (url.includes("://localhost")) {
      return await tryOnce(url.replace("://localhost", "://127.0.0.1"));
    }
    throw err;
  }
}

export type MemoryType = "user" | "feedback" | "project" | "reference" | (string & {});

export interface MemoryUpdateOp {
  action: "upsert" | "delete";
  filename: string;
  name?: string;
  description?: string;
  type?: MemoryType;
  body?: string;
}

interface MemoryState {
  processed: string[];
  lastRunAt?: string;
}

const INDEX_HEADER = "# Memory Index\n";

function normName(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function resolveProjectMemoryDir(projectName: string, sessions: Session[]): string {
  const ghRoot = path.join(os.homedir(), "Desktop", "GitHub");
  const targetNorm = normName(projectName);
  for (const cat of ["apps", "games", "extensions", "tools"]) {
    const catDir = path.join(ghRoot, cat);
    if (!fs.existsSync(catDir)) continue;
    try {
      for (const entry of fs.readdirSync(catDir)) {
        if (normName(entry) === targetNorm) {
          const memDir = path.join(catDir, entry, ".agents", "memory");
          fs.mkdirSync(memDir, { recursive: true });
          return memDir;
        }
      }
    } catch {
      // ignore unreadable dir
    }
  }
  const sample = sessions.find((s) => s.rel_path && s.rel_path.startsWith("projects/"));
  const parts = sample ? sample.rel_path.split("/") : [];
  const cat = parts[1] || "other";
  const fallback = path.join(ghRoot, "obsidian-vault", "projects", cat, projectName, "memory");
  fs.mkdirSync(fallback, { recursive: true });
  return fallback;
}

export function parseMemoryUpdatesJson(raw: string): MemoryUpdateOp[] {
  if (!raw) return [];
  const cleaned = raw.trim().replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```\s*$/i, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start < 0 || end <= start) return [];
  try {
    const parsed = JSON.parse(cleaned.slice(start, end + 1));
    const arr = Array.isArray(parsed?.updates) ? parsed.updates : [];
    return arr
      .filter((u: any) => u && typeof u.filename === "string" && u.filename.endsWith(".md") && u.filename !== "MEMORY.md")
      .map((u: any) => ({
        action: u.action === "delete" ? "delete" : "upsert",
        filename: path.basename(u.filename).replace(/[^a-zA-Z0-9._-]/g, "_"),
        name: typeof u.name === "string" ? u.name.trim() : undefined,
        description: typeof u.description === "string" ? u.description.replace(/\r?\n/g, " ").trim() : undefined,
        type:
          typeof u.type === "string" && u.type.trim()
            ? (u.type.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "-") as MemoryType)
            : "project",
        body: typeof u.body === "string" ? u.body.trim() : ""
      }));
  } catch {
    return [];
  }
}

export function redactSecrets(text: string): string {
  return text
    .replace(/\b(sk-(?:ant-|proj-)?[A-Za-z0-9_-]{20,})\b/g, "[REDACTED]")
    .replace(/\b(AIza[0-9A-Za-z_-]{20,})\b/g, "[REDACTED]")
    .replace(/\b(gh[pousr]_[A-Za-z0-9_]{20,})\b/g, "[REDACTED]")
    .replace(/\b(xox[baprs]-[A-Za-z0-9-]{10,})\b/g, "[REDACTED]")
    .replace(/\b(AKIA[0-9A-Z]{16})\b/g, "[REDACTED]")
    .replace(/\bBearer\s+[A-Za-z0-9._-]{16,}/gi, "Bearer [REDACTED]");
}

function backupMemoryDir(memDir: string): void {
  if (!fs.existsSync(memDir)) return;
  const files = fs.readdirSync(memDir).filter((f) => {
    if (!f.endsWith(".md") && f !== ".memory_state.json") return false;
    try {
      return fs.statSync(path.join(memDir, f)).isFile();
    } catch {
      return false;
    }
  });
  if (files.length === 0) return;

  const backupsRoot = path.join(memDir, ".backups");
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const snapDir = path.join(backupsRoot, stamp);
  fs.mkdirSync(snapDir, { recursive: true });
  for (const f of files) {
    fs.copyFileSync(path.join(memDir, f), path.join(snapDir, f));
  }

  // En fazla son 10 yedeği sakla
  const dirs = fs.readdirSync(backupsRoot).sort();
  while (dirs.length > 10) {
    const oldest = dirs.shift();
    if (oldest) {
      try {
        fs.rmSync(path.join(backupsRoot, oldest), { recursive: true, force: true });
      } catch {
        /* ignore */
      }
    }
  }
}

function buildMemoryPrompt(
  provider: MemoryProviderId,
  projectName: string,
  existingText: string,
  sessionBlocks: string[]
): string {
  const isLocal = provider === "lmstudio" || provider === "local";
  const sessionsJoined = sessionBlocks.join("\n\n");
  const jsonSpec = `Yalnızca geçerli saf JSON döndür (markdown kod bloğu veya açıklama ekleme; tüm oturumları kapsa, örnek dosya adını kopyalama):
{
  "updates": [
    {
      "action": "upsert",
      "filename": "<konu_veya_tur_dosyasi>.md",
      "name": "<tur>-<kisa-konu>",
      "description": "Tek cümlelik özet",
      "type": "feedback",
      "body": "Kural metni...\\n\\n**Why:** ...\\n**How to apply:** ..."
    }
  ]
}
Güncelleme yoksa {"updates": []} döndür.`;

  if (isLocal) {
    return `Sen Anthropic Auto Memory küratörüsün. Görevin yalnızca KALICI, tekrar kullanılabilir bilgileri uygun konu dosyalarına ayırmaktır (ana türler aşağıdadır; gerektiğinde patterns, debugging veya konuya özel başka tür/dosya adı da kullanabilirsin):
- user: Kullanıcının rolü, çalışma tarzı, iletişim tercihleri
- feedback: Kullanıcının koyduğu kurallar, düzeltmeler veya onayladığı yaklaşımlar (MUTLAKA **Why:** ve **How to apply:** içermeli)
- project: Koddan çıkmayan aktif ürün hedefi, sürüm durumu, teslim tarihi (YYYY-MM-DD), ürün kararı
- reference: Kod dışı sistemlerin/standartların konumu (secret içermez)

KESİN YASAKLAR:
- Dosya yolu veya adı YAZMA (ör. index.css, src/App.tsx, .ah-page YAZMA).
- Framework/kütüphane/CSS sınıf adı YAZMA (ör. Vite, React, Tailwind YAZMA).
- Tek seferlik bug/debug çözümü, git geçmişi veya secret/token YAZMA.
- Kullanıcının koyduğu tasarım/süreç/doküman kurallarını "project" içine gömme; bunlar "feedback" olmalıdır.
- Bu talimat metnindeki bellek kurallarını asla hafıza dosyası olarak kaydetme; yalnızca oturum metinlerinden çıkar.
- Ağır teknik jargon kullanma; hem AI'nın hem kullanıcının tek bakışta anlayacağı sade, net, günlük Türkçe ile yaz.

ÖRNEK (YANLIŞ vs DOĞRU):
- YANLIŞ: "index.css içinde hex karşılığı olmalı ve .ah-page bozulmamalı, Vite+React kullanılıyor." (Dosya/CSS/framework sızdırmış!)
- DOĞRU (feedback): "Arayüz renklerini güncellerken mevcut tasarım havasını koru ve A4/PDF çıktısının kaymasına izin verme.\\n\\n**Why:** Kullanıcı görünümü yenilerken ödev çıktısının ve mevcut tasarım dilinin bozulmamasını istiyor.\\n**How to apply:** Renk ve görünüm değişikliklerinde mevcut palete uy; değişiklik sonrası PDF ve baskı görünümünü mutlaka kontrol et."

## MEVCUT HAFIZA DOSYALARI (${projectName})
${existingText}

## YENİ OTURUMLAR (ESKİDEN YENİYE)
${sessionsJoined}

${jsonSpec}`;
  }

  return `Sen Anthropic Auto Memory (Claude Code resmî bellek spec'i) küratörüsün. Görevin oturumlardaki kalıcı bilgileri uygun konu dosyalarına ayırmak, mevcut kayıtlarla çelişen veya eskiyenleri güncellemek/silmektir (4 ana tür önerilir, gerektiğinde farklı konu türü/dosyası da açılabilir):

## ÖNERİLEN ANA BELLEK TÜRLERİ (Gerekirse Farklı Konu Türü Kullanılabilir)
1. user: Kullanıcının rolü, uzmanlığı, hedefleri, iletişim ve çalışma tercihleri.
2. feedback: Kullanıcının koyduğu kurallar, düzeltmeler VE onaylanan iyi yaklaşımlar. Gövdede MUTLAKA "**Why:** ..." ve "**How to apply:** ..." satırları bulunmalıdır.
3. project: Koddan ve git geçmişinden çıkarılamayan devam eden iş, hedef, teslim tarihi ve kararlar. Göreli tarihleri ("yarın", "gelecek hafta") mutlak YYYY-MM-DD tarihine çevir.
4. reference: Kod tabanı dışındaki sistemlerin/araçların konumu (Linear, Grafana, Jira, dış standart vb.; secret içermez).

## RESMÎ HARİÇ TUTMA KURALLARI (BUNLARI ASLA YAZMA)
- Koddan türetilebilen her şey: mimari, dosya yolları/adları, framework/kütüphane/CSS sınıf adları, sözdizimi.
- Git geçmişi ve son değişiklikler (git log / git blame yetkilidir).
- Kalıcı bir ders içermeyen tek seferlik bug/debug çözümleri.
- CLAUDE.md / AGENTS.md içinde zaten yazan genel kurallar.
- Geçici görev detayları ve anlık konuşma bağlamı.
- Secret'lar, API anahtarları, parolalar ve ham listeler (liste yerine çıkarım yaz).

## DİL VE KONSOLİDASYON
- Bu talimat metnindeki bellek kurallarını asla hafıza dosyası olarak kaydetme; yalnızca oturum metinlerinde geçen gerçek kullanıcı kararlarını çıkar.
- Kullanıcının arayüz, dil ayrımı, baskı/çıktı veya çalışma düzeni hakkında koyduğu kalıcı tercih ve düzeltmeleri "project" içine gömmeyip mutlaka ayrı "feedback" dosyası olarak kaydet.
- Ağır teknik jargon veya robotik kalıplar kullanma; hem AI'nın hem kullanıcının tek bakışta anlayacağı sade, net, günlük Türkçe ile yaz.
- Mevcut kayıtları oku: aynı konuda tekrar açma (mevcut dosyayı aynı filename ile güncelle), çelişki veya artık geçersiz bilgi varsa "upsert" ile düzelt ya da "delete" ile kaldır.

## MEVCUT HAFIZA DOSYALARI (${projectName})
${existingText}

## YENİ OTURUMLAR (ESKİDEN YENİYE)
${sessionsJoined}

${jsonSpec}`;
}

export function buildMemoryIndex(entries: Array<{ filename: string; title: string; description: string }>): string {
  const lines = entries.slice(0, 180).map((e) => `- [${e.title}](${e.filename}) — ${e.description}`);
  let out = INDEX_HEADER + (lines.length ? "\n" + lines.join("\n") + "\n" : "");
  while (Buffer.byteLength(out, "utf8") > 20000 && lines.length > 0) {
    lines.pop();
    out = INDEX_HEADER + (lines.length ? "\n" + lines.join("\n") + "\n" : "");
  }
  return out;
}

function readExistingMemories(memDir: string): Array<{ filename: string; title: string; description: string; content: string }> {
  if (!fs.existsSync(memDir)) return [];
  const out: Array<{ filename: string; title: string; description: string; content: string }> = [];
  for (const fname of fs.readdirSync(memDir).sort()) {
    if (!fname.endsWith(".md") || fname === "MEMORY.md" || fname.startsWith(".")) continue;
    const fullPath = path.join(memDir, fname);
    try {
      if (!fs.statSync(fullPath).isFile()) continue;
    } catch {
      continue;
    }
    const raw = fs.readFileSync(fullPath, "utf8");
    const nameMatch = raw.match(/^name:\s*(.+)$/m);
    const descMatch = raw.match(/^description:\s*(.+)$/m);
    out.push({
      filename: fname,
      title: (nameMatch ? nameMatch[1].trim() : fname.replace(/\.md$/, "")).replace(/^["']|["']$/g, ""),
      description: (descMatch ? descMatch[1].trim() : "Hafıza kaydı").replace(/^["']|["']$/g, ""),
      content: raw
    });
  }
  return out;
}

function extractDigestForLLM(content: string, maxChars: number = 12000): string {
  const lines = content.split(/\r?\n/);
  const picked: string[] = [];
  let mode: "user" | "ai" | null = null;
  let inCode = false;
  let inNoiseCallout = false;

  for (const line of lines) {
    const t = line.trim();
    if (t.startsWith("```")) {
      inCode = !inCode;
      continue;
    }
    if (inCode) continue;

    if (/^##\s+.*?KULLANICI/i.test(t)) {
      mode = "user";
      inNoiseCallout = false;
      picked.push("KULLANICI:");
      continue;
    }
    if (/^##\s+.*?(ASİSTAN|ASSISTANT|MODEL|CLAUDE|CODEX|ANTIGRAVITY)/i.test(t)) {
      mode = "ai";
      inNoiseCallout = false;
      picked.push("ASİSTAN:");
      continue;
    }
    if (!mode || !t || t.startsWith("---")) continue;

    // Düşünme / araç / terminal / otomasyon callout bloklarını atla
    if (/^>\s*\[!/.test(t)) {
      inNoiseCallout = /(düşün|think|araç|tool|terminal|komut|otomasyon|auto)/i.test(t);
      continue;
    }
    if (inNoiseCallout) {
      if (t.startsWith(">")) continue;
      inNoiseCallout = false;
    }

    picked.push(t.startsWith(">") ? t.replace(/^>\s?/, "") : t);
  }
  const joined = picked.join("\n");
  return joined.length > maxChars ? joined.slice(0, maxChars) + "\n..." : joined;
}

const DEFAULT_PROVIDER_CHAR_LIMITS: Record<MemoryProviderId, number> = {
  gemini: 240000,     // ~1M context
  codex: 180000,      // gpt-6-luna: 272K context
  anthropic: 150000,  // Claude: 200K context
  openai: 90000,      // GPT-4o / DeepSeek: 128K context
  opencode: 70000,    // OpenCode free modeller: 64K-128K
  local: 20000,       // Ollama varsayılan
  lmstudio: 12000     // LM Studio varsayılan (loaded_context_length yoksa)
};

async function resolveBatchCharBudget(settings: AICockpitSettings): Promise<number> {
  const provider: MemoryProviderId =
    settings.memoryProvider && settings.memoryProvider in DEFAULT_PROVIDER_CHAR_LIMITS
      ? settings.memoryProvider
      : "gemini";

  const customLimit = settings.memoryCharLimits?.[provider];
  if (typeof customLimit === "number" && customLimit >= 2000) {
    return customLimit;
  }

  if (provider === "lmstudio") {
    const baseUrl = (settings.memoryBaseUrl || "http://127.0.0.1:1234/v1/chat/completions").trim();
    const originMatch = baseUrl.match(/^(https?:\/\/[^/]+)/i);
    if (originMatch) {
      try {
        const data = await requestJson(`${originMatch[1]}/api/v0/models`, { method: "GET" });
        const list = Array.isArray(data?.data) ? data.data : [];
        const target = list.find((m: any) => m?.id === settings.memoryModel) || list.find((m: any) => m?.state === "loaded");
        const loadedCtx = Number(target?.loaded_context_length || target?.max_context_length || 0);
        if (loadedCtx > 0) {
          // Çıktı + mevcut hafıza + sistem istemi için ~%45 pay bırak, token başına ~3 karakter hesapla
          const safeTokens = Math.max(2048, Math.floor(loadedCtx * 0.55));
          return Math.min(24000, safeTokens * 3);
        }
      } catch {
        // /api/v0/models yoksa varsayılana düş
      }
    }
  }

  return DEFAULT_PROVIDER_CHAR_LIMITS[provider];
}

async function callLLM(prompt: string, settings: AICockpitSettings): Promise<string> {
  const rawProvider = settings.memoryProvider as string | undefined;
  const provider: MemoryProviderId =
    rawProvider === "opencode" ||
    rawProvider === "codex" ||
    rawProvider === "gemini" ||
    rawProvider === "anthropic" ||
    rawProvider === "openai" ||
    rawProvider === "lmstudio" ||
    rawProvider === "local"
      ? rawProvider
      : "gemini";
  const apiKey = (settings.memoryApiKeys?.[provider] || "").trim();

  if (provider === "codex") {
    const model = settings.memoryModel || "gpt-6-luna";
    const tmpOut = path.join(os.tmpdir(), `aic_codex_out_${Date.now()}.txt`);
    try {
      return await new Promise<string>((resolve, reject) => {
        const child = spawn(
          "codex",
          [
            "exec",
            "--ephemeral",
            "--skip-git-repo-check",
            "-s",
            "read-only",
            "-m",
            model,
            "-c",
            'model_reasoning_effort="low"',
            "-o",
            `"${tmpOut}"`,
            "-"
          ],
          { stdio: ["pipe", "pipe", "pipe"], shell: true, windowsHide: true }
        );
        let out = "";
        let err = "";
        const timer = setTimeout(() => {
          try { child.kill(); } catch { /* ignore */ }
          reject(new Error("Codex zaman aşımı (180s)"));
        }, 180000);
        child.stdout?.on("data", (d) => { out += d.toString(); });
        child.stderr?.on("data", (d) => { err += d.toString(); });
        child.on("error", (e) => { clearTimeout(timer); reject(e); });
        child.on("close", (code) => {
          clearTimeout(timer);
          if (fs.existsSync(tmpOut)) {
            const txt = fs.readFileSync(tmpOut, "utf8").trim();
            if (txt) {
              resolve(txt);
              return;
            }
          }
          if (code !== 0 && !out.trim()) reject(new Error(err.trim() || `Codex exit ${code}`));
          else resolve(out);
        });
        child.stdin?.write(prompt);
        child.stdin?.end();
      });
    } finally {
      try { if (fs.existsSync(tmpOut)) fs.unlinkSync(tmpOut); } catch { /* ignore */ }
    }
  }

  if (provider === "opencode") {
    const model = settings.memoryModel || settings.memoryOpencodeModel || "opencode/deepseek-v4.1-flash-free";
    const tmpPrompt = path.join(os.tmpdir(), `aic_mem_prompt_${Date.now()}.txt`);
    fs.writeFileSync(tmpPrompt, prompt, "utf8");
    try {
      return await new Promise<string>((resolve, reject) => {
        const child = spawn(
          "opencode",
          [
            "run",
            "--standalone",
            "--archived",
            "--title",
            `"[AutoMemory]"`,
            "-m",
            model,
            "--file",
            `"${tmpPrompt}"`,
            `"Talimati uygula ve yalnizca gecerli JSON dondur."`
          ],
          { stdio: ["ignore", "pipe", "pipe"], shell: true, windowsHide: true }
        );
        let out = "";
        let err = "";
        const timer = setTimeout(() => {
          try { child.kill(); } catch { /* ignore */ }
          reject(new Error("OpenCode zaman aşımı (180s)"));
        }, 180000);
        child.stdout?.on("data", (d) => { out += d.toString(); });
        child.stderr?.on("data", (d) => { err += d.toString(); });
        child.on("error", (e) => { clearTimeout(timer); reject(e); });
        child.on("close", (code) => {
          clearTimeout(timer);
          if (code !== 0 && !out.trim()) reject(new Error(err.trim() || `OpenCode exit ${code}`));
          else resolve(out);
        });
      });
    } finally {
      try { fs.unlinkSync(tmpPrompt); } catch { /* ignore */ }
    }
  }

  if (provider === "gemini") {
    if (!apiKey) throw new Error("Google Gemini API anahtarı ayarlanmamış (AI Kokpit Ayarları).");
    const model = settings.memoryModel || "gemini-2.5-flash";
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const data = await requestJson(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.2 }
      })
    });
    return data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
  }

  if (provider === "anthropic") {
    if (!apiKey) throw new Error("Anthropic API anahtarı ayarlanmamış (AI Kokpit Ayarları).");
    const model = settings.memoryModel || "claude-sonnet-4-20250514";
    const data = await requestJson("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify({
        model,
        max_tokens: 4096,
        temperature: 0.2,
        messages: [{ role: "user", content: prompt }]
      })
    });
    const block = Array.isArray(data?.content) ? data.content.find((b: any) => b.type === "text") : null;
    return block?.text || "";
  }

  const isLocal = provider === "local" || provider === "lmstudio";
  const defaultLocalUrl =
    provider === "lmstudio" ? "http://127.0.0.1:1234/v1/chat/completions" : "http://127.0.0.1:11434/v1/chat/completions";
  const url = isLocal
    ? settings.memoryBaseUrl || settings.memoryLocalUrl || defaultLocalUrl
    : settings.memoryBaseUrl || "https://api.openai.com/v1/chat/completions";
  const model =
    settings.memoryModel ||
    (provider === "lmstudio" ? "local-model" : isLocal ? settings.memoryLocalModel || "qwen2.5:14b" : "gpt-4o-mini");

  if (!isLocal && !apiKey) {
    throw new Error("OpenAI / Uyumlu API anahtarı ayarlanmamış (AI Kokpit Ayarları).");
  }

  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (apiKey) headers["Authorization"] = `Bearer ${apiKey}`;

  const payload: Record<string, any> = {
    model,
    temperature: 0.2,
    messages: [{ role: "user", content: prompt }]
  };
  if (provider === "lmstudio") {
    payload.reasoning_effort = "none";
  }

  const data = await requestJson(url, {
    method: "POST",
    headers,
    body: JSON.stringify(payload)
  });
  return data?.choices?.[0]?.message?.content || "";
}

export type MemoryProgressPhase = "preparing" | "running" | "done" | "cancelled" | "error";

export interface MemoryProgress {
  project: string;
  phase: MemoryProgressPhase;
  done: number;
  total: number;
  batchIndex: number;
  totalBatches: number;
  updatedFiles: number;
  message: string;
}

export async function generateProjectMemory(
  app: App,
  projectName: string,
  allProjectSessions: Session[],
  settings: AICockpitSettings,
  options?: { onProgress?: (p: MemoryProgress) => void; signal?: AbortSignal }
): Promise<{ processedCount: number; updatedFiles: number; memDir: string }> {
  const emit = (p: MemoryProgress) => {
    try { options?.onProgress?.(p); } catch { /* ignore */ }
  };

  const memDir = resolveProjectMemoryDir(projectName, allProjectSessions);
  const statePath = path.join(memDir, ".memory_state.json");
  let state: MemoryState = { processed: [] };
  if (fs.existsSync(statePath)) {
    try { state = JSON.parse(fs.readFileSync(statePath, "utf8")); } catch { state = { processed: [] }; }
  }
  const doneSet = new Set(state.processed || []);

  // En eskiden en yeniye sırala (kronolojik)
  const chronological = allProjectSessions
    .slice()
    .sort((a, b) => (a.date > b.date ? 1 : a.date < b.date ? -1 : 0));

  const pending = chronological.filter((s) => !doneSet.has(s.rel_path || s.folder));
  if (!pending.length) {
    const msg = `"${projectName}" için tüm oturumlar (${chronological.length}) zaten hafızaya işlenmiş.`;
    new Notice(msg);
    emit({
      project: projectName,
      phase: "done",
      done: chronological.length,
      total: chronological.length,
      batchIndex: 0,
      totalBatches: 0,
      updatedFiles: 0,
      message: msg
    });
    return { processedCount: 0, updatedFiles: 0, memDir };
  }

  const batchCharBudget = await resolveBatchCharBudget(settings);
  const modelLabel = settings.memoryModel || settings.memoryProvider || "model";

  emit({
    project: projectName,
    phase: "preparing",
    done: 0,
    total: pending.length,
    batchIndex: 0,
    totalBatches: 1,
    updatedFiles: 0,
    message: `${projectName}: ${pending.length} oturum uzunluğa göre gruplanıyor (${modelLabel})...`
  });

  // Her oturumun tavanı da seçilen AI sağlayıcısının bütçesine göre belirlenir
  const perSessionMax = Math.max(4000, Math.floor(batchCharBudget * 0.85));
  const prepared: Array<{ session: Session; block: string }> = [];
  for (const s of pending) {
    const { content } = await getSessionChatContent(app, s);
    const digest = redactSecrets(extractDigestForLLM(content || s.title, perSessionMax));
    prepared.push({
      session: s,
      block: `#### [${s.date}] ${s.title} (${s.agent})\n${digest}`
    });
  }

  const batches: Array<Array<{ session: Session; block: string }>> = [];
  let curBatch: Array<{ session: Session; block: string }> = [];
  let curChars = 0;
  for (const item of prepared) {
    const len = item.block.length + 2;
    if (curBatch.length > 0 && curChars + len > batchCharBudget) {
      batches.push(curBatch);
      curBatch = [];
      curChars = 0;
    }
    curBatch.push(item);
    curChars += len;
  }
  if (curBatch.length > 0) batches.push(curBatch);

  const totalBatches = batches.length;
  let processedNow = 0;
  let updatedFiles = 0;
  let backedUpThisRun = false;

  try {
    for (let bIdx = 0; bIdx < batches.length; bIdx++) {
      if (options?.signal?.aborted) {
        emit({
          project: projectName,
          phase: "cancelled",
          done: processedNow,
          total: pending.length,
          batchIndex: bIdx,
          totalBatches,
          updatedFiles,
          message: `${projectName}: Durduruldu (${processedNow}/${pending.length} oturum işlendi, ${updatedFiles} dosya yazıldı).`
        });
        return { processedCount: processedNow, updatedFiles, memDir };
      }

      const batchNum = bIdx + 1;
      const batch = batches[bIdx];

      emit({
        project: projectName,
        phase: "running",
        done: processedNow,
        total: pending.length,
        batchIndex: batchNum,
        totalBatches,
        updatedFiles,
        message: `${projectName}: Grup ${batchNum}/${totalBatches} (${batch.length} oturum • ${modelLabel}) işleniyor... (${processedNow}/${pending.length} • ${updatedFiles} dosya)`
      });

      const existing = readExistingMemories(memDir);
      const existingText = existing.length
        ? existing.map((m) => `### ${m.filename}\n${m.content}`).join("\n\n")
        : "(Henüz mevcut hafıza dosyası yok)";

      const sessionBlocks = batch.map((item) => item.block);

      const prompt = buildMemoryPrompt(settings.memoryProvider, projectName, existingText, sessionBlocks);

      const rawReply = await callLLM(prompt, settings);
      const ops = parseMemoryUpdatesJson(rawReply);

      if (ops.length > 0 && !backedUpThisRun) {
        backupMemoryDir(memDir);
        backedUpThisRun = true;
      }

      const deleteTargets = ops.filter((o) => o.action === "delete" && fs.existsSync(path.join(memDir, o.filename)));
      const blockDeletes = existing.length >= 3 && deleteTargets.length / existing.length > 0.3;
      if (blockDeletes) {
        new Notice(`Silme muhafızı (${projectName}): Tek seferde ${deleteTargets.length}/${existing.length} dosya silme engellendi.`, 6000);
      }

      for (const op of ops) {
        const target = path.join(memDir, op.filename);
        if (op.action === "delete") {
          if (!blockDeletes && fs.existsSync(target)) {
            fs.unlinkSync(target);
            updatedFiles++;
          }
        } else {
          const today = new Date().toISOString().slice(0, 10);
          const name = (op.name || op.filename).replace(/\.md$/, "").replace(/_/g, "-");
          const md = redactSecrets(
            `---\nname: ${name}\ndescription: ${op.description || ""}\nmetadata:\n  type: ${op.type || "project"}\n  modified: ${today}\n---\n\n${op.body || ""}\n`
          );
          fs.writeFileSync(target, md, "utf8");
          updatedFiles++;
        }
      }

      for (const item of batch) doneSet.add(item.session.rel_path || item.session.folder);
      processedNow += batch.length;
      state = { processed: [...doneSet], lastRunAt: new Date().toISOString() };
      fs.writeFileSync(statePath, JSON.stringify(state, null, 2), "utf8");

      const latest = readExistingMemories(memDir);
      fs.writeFileSync(path.join(memDir, "MEMORY.md"), buildMemoryIndex(latest), "utf8");
    }

    const doneMsg = `Tamamlandı (${projectName}): ${processedNow} oturum işlendi, ${updatedFiles} dosya yazıldı.`;
    emit({
      project: projectName,
      phase: "done",
      done: pending.length,
      total: pending.length,
      batchIndex: totalBatches,
      totalBatches,
      updatedFiles,
      message: doneMsg
    });
    new Notice(doneMsg, 6000);
    return { processedCount: processedNow, updatedFiles, memDir };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : String(err);
    emit({
      project: projectName,
      phase: "error",
      done: processedNow,
      total: pending.length,
      batchIndex: 0,
      totalBatches,
      updatedFiles,
      message: `Hata (${projectName}): ${errMsg}`
    });
    throw err;
  }
}
