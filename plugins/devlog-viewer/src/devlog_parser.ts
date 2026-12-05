// DevLog file path matching, metadata extraction, and entry parsing
import { t } from "./i18n";
import { parseFrontmatter, markdownToHtml } from "./markdown";
import { DevLogEntry } from "./types";

export function isDevlogOrLearnPath(filePath: string): boolean {
  const pLower = filePath.replace(/\\/g, "/").toLowerCase();
  if (
    pLower.startsWith("plugins/") ||
    pLower.includes("/plugins/") ||
    pLower.startsWith("artifacts/") ||
    pLower.includes("/artifacts/") ||
    pLower.startsWith(".obsidian/") ||
    pLower.includes("/.obsidian/") ||
    pLower.endsWith("/skill.md") ||
    pLower === "skill.md"
  ) {
    return false;
  }
  const isDevlogPath =
    pLower.includes("/devlogs/") ||
    pLower.includes("/devlog/") ||
    pLower.includes("devlogs_eski") ||
    pLower.includes("devlog");
  const isLearnPath =
    pLower.includes("learning_proposal") ||
    pLower.includes("learning-proposal") ||
    pLower.includes("/learn/") ||
    pLower.endsWith("-learn.md") ||
    pLower.endsWith("_learn.md");
  return isDevlogPath || isLearnPath;
}

export function extractProjectFromPath(filePath: string): string {
  if (!filePath) return t("common.generic");
  const norm = filePath.replace(/\\/g, "/");
  const catMatch = norm.match(/(?:^|\/)projects\/(?:games|apps|tools|extensions|other)\/([^/]+)/i);
  if (catMatch && catMatch[1]) return catMatch[1];
  const projMatch = norm.match(/(?:^|\/)projects\/([^/]+)/i);
  if (projMatch && projMatch[1]) return projMatch[1];
  if (/(?:^|\/)Genel_Sohbetler\//i.test(norm)) return "Genel_Sohbetler";
  const archMatch = norm.match(/\/analysis_kayitlari\/([^/]+)/i);
  if (archMatch && archMatch[1]) return archMatch[1];
  return t("common.generic");
}

export function extractDateFromPathOrText(filePath: string, text: string): string {
  const norm = (filePath || "").replace(/\\/g, "/");
  const pathMatch = norm.match(/(\d{4}-\d{2}-\d{2})/);
  if (pathMatch) return pathMatch[1];

  const textMatch = (text || "").match(/(\d{4}-\d{2}-\d{2})/);
  if (textMatch) return textMatch[1];

  return new Date().toISOString().slice(0, 10);
}

export function extractHeadlineFromBody(text: string): string {
  if (!text) return "";
  const lines = text.split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    const hMatch = trimmed.match(/^#{1,3}\s+(.+)$/);
    if (hMatch) {
      return hMatch[1].replace(/[`*]/g, "").trim();
    }
  }
  return "";
}

export function extractSummaryFromBody(text: string): string {
  if (!text) return "";
  const lines = text.split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (trimmed.startsWith("#")) continue;
    if (trimmed === "---") continue;
    if (trimmed.startsWith("```")) continue;
    if (trimmed.startsWith(">")) continue;
    if (trimmed.startsWith("* **") || trimmed.startsWith("- **")) continue;
    if (trimmed.length > 20) {
      return trimmed.slice(0, 320);
    }
  }
  return "";
}

function normalizeVerification(rawVerification: any): string | null {
  if (!rawVerification) return null;
  if (typeof rawVerification === "object" && rawVerification !== null) {
    return rawVerification.status || "unverified";
  }
  return String(rawVerification);
}

function detectLearnContent(normalizedPath: string, rawContent: string): boolean {
  const pathLower = normalizedPath.toLowerCase();
  const rawLower = rawContent.toLowerCase();
  return (
    pathLower.includes("learning_proposal") ||
    pathLower.includes("learning-proposal") ||
    rawLower.includes("learning proposal") ||
    rawLower.includes("öğrenme önerisi") ||
    rawLower.includes("öğrenilen ders") ||
    rawLower.includes("type: learn") ||
    rawLower.includes("#learn") ||
    rawContent.includes("Kullanıcının `/learn` talebi doğrultusunda")
  );
}

export function parseDevLogContent(rawContent: string, filePath: string = ""): DevLogEntry | null {
  if (!rawContent || !rawContent.trim()) return null;

  const normalizedPath = filePath.replace(/\\/g, "/");
  const { meta, body } = parseFrontmatter(rawContent);
  const isLearnContent = detectLearnContent(normalizedPath, rawContent);

  // Standard DevLog with frontmatter
  if (meta && (meta.occurredOn || meta.date)) {
    const occurredOn = String(meta.occurredOn || meta.date);
    const htmlContent = markdownToHtml(body);
    const verification = normalizeVerification(meta.verification);

    const isLearn = isLearnContent ||
      meta.type === "learn" ||
      meta.entryType === "learn" ||
      (Array.isArray(meta.tags) && meta.tags.some((tagItem: string) => {
        const tl = String(tagItem).toLowerCase();
        return tl === "learn" || tl === "öğrenilen-ders" || tl === "ogrenilen-ders";
      }));

    const tags: string[] = Array.isArray(meta.tags) ? [...meta.tags] : [];
    if (isLearn && !tags.some((tagItem) => String(tagItem).toLowerCase().includes("learn"))) {
      tags.push("learn");
    }

    return {
      meta: {
        id: meta.id || `devlog-${occurredOn}-${meta.entryNumber || 1}`,
        project: meta.project || extractProjectFromPath(normalizedPath),
        occurredOn,
        dayNumber: Number(meta.dayNumber) || 1,
        entryNumber: Number(meta.entryNumber) || 1,
        headline: meta.headline || extractHeadlineFromBody(body) || t("common.defaultHeadline"),
        summary: meta.summary || extractSummaryFromBody(body) || "",
        tags,
        references: Array.isArray(meta.references) ? meta.references : [],
        telemetry: meta.telemetry || {},
        git: meta.git || { added: 0, deleted: 0, commits: [], files: [] },
        verification,
        outcome: meta.outcome || null,
        media: Array.isArray(meta.media) ? meta.media : [],
        isLearn
      },
      rawMarkdown: body,
      htmlContent,
      filePath
    };
  }

  // Learn Proposal / Learn format without standard devlog frontmatter
  if (isLearnContent) {
    const project = (meta && meta.project) || extractProjectFromPath(normalizedPath);
    const occurredOn = (meta && (meta.occurredOn || meta.date)) || extractDateFromPathOrText(normalizedPath, rawContent);
    const headline = (meta && meta.headline) || extractHeadlineFromBody(body || rawContent) || t("common.learningProposal");
    const summary = (meta && meta.summary) || extractSummaryFromBody(body || rawContent) || "";
    const tags = Array.isArray(meta?.tags) ? [...meta.tags] : ["learn", "ogrenilen-ders"];
    if (!tags.includes("learn")) tags.push("learn");

    const htmlContent = markdownToHtml(body || rawContent);
    const cleanSlug = headline.toLowerCase().replace(/[^a-z0-9]/g, "-").replace(/-+/g, "-").slice(0, 24);

    return {
      meta: {
        id: (meta && meta.id) || `learn-${project.toLowerCase()}-${occurredOn}-${cleanSlug || "entry"}`,
        project,
        occurredOn,
        dayNumber: Number(meta?.dayNumber) || 1,
        entryNumber: Number(meta?.entryNumber) || 1,
        headline,
        summary,
        tags,
        references: Array.isArray(meta?.references) ? meta.references : [],
        telemetry: meta?.telemetry || {},
        git: meta?.git || { added: 0, deleted: 0, commits: [], files: [] },
        verification: "verified",
        outcome: meta?.outcome || t("common.learnOutcome"),
        media: Array.isArray(meta?.media) ? meta.media : [],
        isLearn: true
      },
      rawMarkdown: body || rawContent,
      htmlContent,
      filePath
    };
  }

  return null;
}
