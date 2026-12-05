import { App, TFile, Notice, WorkspaceLeaf } from "obsidian";
import type { Session, Highlight } from "./types";
import { t } from "./i18n";

export function openDevLogView(app: App): void {
  const ws = app.workspace;
  const leaves = ws.getLeavesOfType("devlog-view");
  if (leaves.length > 0) {
    const devLeaf = leaves[0];
    if ((devLeaf as any).tabHeaderEl && typeof (devLeaf as any).tabHeaderEl.click === "function") {
      (devLeaf as any).tabHeaderEl.click();
    }
    if ((devLeaf as any).parent && typeof (devLeaf as any).parent.selectTab === "function") {
      (devLeaf as any).parent.selectTab(devLeaf);
    }
    ws.setActiveLeaf(devLeaf, { focus: true });
    ws.revealLeaf(devLeaf);
  } else {
    const cmds = (app as any).commands;
    if (cmds) {
      if (!cmds.executeCommandById("devlog-viewer:open-devlog")) {
        cmds.executeCommandById("devlog-viewer:open-devlog-view");
      }
    }
  }
}

export async function openOrRefreshDevLog(app: App): Promise<void> {
  const ws = app.workspace;
  const leaves = ws.getLeavesOfType("devlog-view");
  if (leaves.length > 0) {
    const devLeaf = leaves[0];
    if ((devLeaf as any).tabHeaderEl && typeof (devLeaf as any).tabHeaderEl.click === "function") {
      (devLeaf as any).tabHeaderEl.click();
    }
    if ((devLeaf as any).parent && typeof (devLeaf as any).parent.selectTab === "function") {
      (devLeaf as any).parent.selectTab(devLeaf);
    }
    ws.setActiveLeaf(devLeaf, { focus: true });
    ws.revealLeaf(devLeaf);
    if (devLeaf.view && typeof (devLeaf.view as any).reloadEntries === "function") {
      await (devLeaf.view as any).reloadEntries();
    }
  } else {
    const cmds = (app as any).commands;
    if (cmds) {
      if (!cmds.executeCommandById("devlog-viewer:open-devlog")) {
        cmds.executeCommandById("devlog-viewer:open-devlog-view");
      }
    }
    setTimeout(async () => {
      const openedLeaves = ws.getLeavesOfType("devlog-view");
      if (openedLeaves.length > 0 && openedLeaves[0].view && typeof (openedLeaves[0].view as any).reloadEntries === "function") {
        await (openedLeaves[0].view as any).reloadEntries();
      }
    }, 350);
  }
}

export async function getSessionChatContent(app: App, s: Session): Promise<{ file: TFile | null; content: string }> {
  const candidates = [
    `${s.rel_path}/${s.chat_file}`,
    s.rel_path,
    `${s.rel_path}/README.md`,
    s.chat_file
  ];
  const all = app.vault.getMarkdownFiles();
  let targetFile: TFile | null = null;

  for (const p of candidates) {
    if (!p) continue;
    const clean = p.replace(/\\/g, "/").replace(/^\//, "");
    const f = app.vault.getAbstractFileByPath(clean);
    if (f instanceof TFile) {
      targetFile = f;
      break;
    }
  }

  if (!targetFile) {
    const match = (s.folder || s.rel_path || s.chat_file || "").match(/_\[([a-f0-9]{8,})\]/i);
    if (match) {
      const cid = match[1];
      targetFile = all.find((f) => f.path.includes(cid) && !f.name.toLowerCase().endsWith("readme.md")) ||
                   all.find((f) => f.path.includes(cid)) || null;
    }
  }

  if (!targetFile && s.chat_file) {
    targetFile = all.find((f) => f.name === s.chat_file) || null;
  }

  if (targetFile) {
    try {
      const content = await app.vault.read(targetFile);
      return { file: targetFile, content };
    } catch (e) {
      console.warn("[ai-cockpit] Dosya okuma hatası:", e);
    }
  }

  return { file: null, content: "" };
}

export function extractChatSummary(content: string, title: string): {
  userGoals: string[];
  keyPoints: string[];
  recommendations: string[];
} {
  const userGoals: string[] = [];
  const keyPoints: string[] = [];
  const recommendations: string[] = [];

  if (!content) {
    return { userGoals: [title], keyPoints: [], recommendations: [] };
  }

  const lines = content.split(/\r?\n/);
  let isUserBlock = false;
  let isAsstBlock = false;
  let userTextBuf: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    const userMatch = trimmed.match(/^##\s+.*?KULLANICI/i);
    const asstMatch = trimmed.match(/^##\s+.*?(ASİSTAN|ASSISTANT|MODEL|CLAUDE|CODEX|ANTIGRAVITY)/i);

    if (userMatch) {
      if (userTextBuf.length > 0) {
        const joined = userTextBuf.join(" ").trim();
        if (joined.length > 5) userGoals.push(joined);
        userTextBuf = [];
      }
      isUserBlock = true;
      isAsstBlock = false;
      continue;
    } else if (asstMatch) {
      if (userTextBuf.length > 0) {
        const joined = userTextBuf.join(" ").trim();
        if (joined.length > 5) userGoals.push(joined);
        userTextBuf = [];
      }
      isUserBlock = false;
      isAsstBlock = true;
      continue;
    }

    if (isUserBlock) {
      if (trimmed.startsWith("---") || trimmed.startsWith("```")) {
        // ignore breaks
      } else if (trimmed.length > 0 && !trimmed.startsWith("#")) {
        if (userTextBuf.length < 5) {
          userTextBuf.push(trimmed);
        }
      }
    } else if (isAsstBlock || (!isUserBlock && !isAsstBlock)) {
      if (/^[-*]\s+(\*\*[^*]+\*\*|`[^`]+`)/.test(trimmed)) {
        const pt = trimmed.replace(/^[-*]\s+/, "");
        if (pt.length > 15 && pt.length < 280) {
          keyPoints.push(pt);
        }
      } else if (/^###\s+/.test(trimmed)) {
        const h3 = trimmed.replace(/^###\s+/, "");
        if (h3.length > 5 && h3.length < 120) {
          recommendations.push(h3);
        }
      }
    }
  }

  if (userTextBuf.length > 0) {
    const joined = userTextBuf.join(" ").trim();
    if (joined.length > 5) userGoals.push(joined);
  }

  return { userGoals, keyPoints, recommendations };
}

export function buildLearningDevLogContent(
  s: Session,
  summary: { userGoals: string[]; keyPoints: string[]; recommendations: string[] },
  highlights: Highlight[],
  chatRelPath: string
): string {
  const safeAgent = (s.agent || "AI").toLowerCase().replace(/[^a-z0-9]/g, "");
  const safeProject = (s.project || "genel").toLowerCase().replace(/[^a-z0-9_]/g, "");
  const safeTitle = (s.title || "oturumu")
    .slice(0, 20)
    .replace(/[\\/:*?"<>|#^\[\]]/g, "")
    .replace(/\s+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "");

  const id = `devlog-learn-${s.date}-${safeAgent}-${safeTitle || "1"}`;

  const goalsList = summary.userGoals.length > 0
    ? summary.userGoals.slice(0, 3).map((g) => `- ${g.slice(0, 250)}`).join("\n")
    : `- ${s.title}`;

  let highlightsBlock = "";
  if (highlights.length > 0) {
    highlightsBlock = `\n### ${t("devlog.highlights.heading")}\n` +
      highlights.map((h, i) => `> [!TIP] ${t("devlog.highlights.item", { n: i + 1, line: h.line })}\n> “${h.text}”`).join("\n\n") + "\n";
  }

  let lessonsBlock = "";
  if (summary.keyPoints.length > 0) {
    lessonsBlock = summary.keyPoints.slice(0, 6).map((k) => `- ${k}`).join("\n");
  } else {
    lessonsBlock = t("devlog.fallback.lessons1", { title: s.title, agent: s.agent }) + "\n" + t("devlog.fallback.lessons2");
  }

  let techBlock = "";
  if (summary.recommendations.length > 0) {
    techBlock = summary.recommendations.slice(0, 4).map((r) => t("devlog.techItem", { title: r })).join("\n");
  } else {
    techBlock = t("devlog.fallback.tech1") + "\n" + t("devlog.fallback.tech2");
  }

  const wikiLink = chatRelPath ? `[[${chatRelPath.replace(/\.md$/, "")}|${s.title}]]` : s.title;

  return `---
id: ${id}
project: ${s.project}
date: ${s.date}
occurredOn: ${s.date}
type: learn
headline: "${s.title.replace(/"/g, '\\"')} — ${t("devlog.headlineSuffix")}"
tags: [learn, ${safeProject}, ${safeAgent}]
---

# 🎓 ${s.title} — ${t("devlog.headlineSuffix")}

- ${t("devlog.meta.project")} \`${s.project}\`
- ${t("devlog.meta.agent")} \`${s.agent}\`
- ${t("devlog.meta.date")} \`${s.date}\`
- ${t("devlog.meta.source")} ${wikiLink}

---

## ${t("devlog.section.context")}
${goalsList}
${highlightsBlock}
## ${t("devlog.section.lessons")}
${lessonsBlock}

## ${t("devlog.section.tech")}
${techBlock}

## ${t("devlog.section.notes")}
${t("devlog.notes.item1")}
${t("devlog.notes.item2")}
`;
}

export async function learnFromSession(app: App, s: Session, highlights: Highlight[]): Promise<void> {
  try {
    new Notice(t("devlog.notice.learning", { title: s.title }));

    const { file, content } = await getSessionChatContent(app, s);
    const summary = extractChatSummary(content, s.title);
    const chatRelPath = file ? file.path : (s.rel_path.endsWith(".md") ? s.rel_path : `${s.rel_path}/${s.chat_file}`);

    const noteMarkdown = buildLearningDevLogContent(s, summary, highlights, chatRelPath);

    const safeTitle = (s.title || "oturumu")
      .slice(0, 20)
      .replace(/[\\/:*?"<>|#^\[\]]/g, "")
      .replace(/\s+/g, "_")
      .replace(/_+/g, "_")
      .replace(/^_|_$/g, "");
    const safeAgent = (s.agent || "ai").toLowerCase().replace(/[^a-z0-9]/g, "");
    const fileName = `${s.date}_learn_${safeAgent}_${safeTitle || "not"}.md`;
    const targetPath = `devlogs/${fileName}`;

    if (!await app.vault.adapter.exists("devlogs")) {
      try {
        await app.vault.createFolder("devlogs");
      } catch (e) {
        console.debug("[ai-cockpit] devlogs createFolder:", e);
      }
    }

    const existing = app.vault.getAbstractFileByPath(targetPath);
    if (existing instanceof TFile) {
      await app.vault.modify(existing, noteMarkdown);
    } else {
      await app.vault.create(targetPath, noteMarkdown);
    }

    await openOrRefreshDevLog(app);
    new Notice(t("devlog.notice.saved"));
  } catch (err) {
    console.error("[ai-cockpit] Öğrenme notu kaydedilirken hata:", err);
    new Notice(t("devlog.notice.failed", { error: String(err) }));
  }
}
