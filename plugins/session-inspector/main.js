const { Plugin, TFile, Modal } = require("obsidian");

const HOVER_SOURCE_ID = "session-inspector-floating";

class SwarmBoardModal extends Modal {
  constructor(app, ctx, items, onOpenFile, boardFile = null) {
    super(app);
    this.ctx = ctx;
    this.items = items;
    this.onOpenFile = onOpenFile;
    this.boardFile = boardFile;
    this.activeTab = boardFile ? "board" : "members";
    this.selectedIdx = -1;
    this.boardFilter = "ALL";
    this.searchQuery = "";
  }

  _agentColor(name) {
    const palette = ["#f59e0b", "#a855f7", "#22c55e", "#3b82f6", "#ec4899", "#06b6d4", "#eab308", "#ef4444"];
    let h = 0;
    for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
    return palette[h % palette.length];
  }

  _appendPixelBee(container, name, size = 24) {
    const color = this._agentColor(name);
    const wrap = container.createSpan({ cls: "si-bee-wrap" });
    wrap.style.width = `${size}px`;
    wrap.style.height = `${size}px`;
    wrap.innerHTML = `<svg viewBox="0 0 32 32" width="${size}" height="${size}" shape-rendering="crispEdges">
      <rect x="9" y="11" width="15" height="1" fill="${color}"/>
      <rect x="7" y="12" width="18" height="1" fill="${color}"/>
      <rect x="5" y="13" width="3" height="1" fill="${color}"/>
      <rect x="11" y="13" width="3" height="1" fill="${color}"/>
      <rect x="17" y="13" width="9" height="1" fill="${color}"/>
      <rect x="4" y="14" width="2" height="1" fill="${color}"/>
      <rect x="10" y="14" width="3" height="1" fill="${color}"/>
      <rect x="17" y="14" width="10" height="1" fill="${color}"/>
      <rect x="4" y="15" width="2" height="1" fill="${color}"/>
      <rect x="9" y="15" width="5" height="1" fill="${color}"/>
      <rect x="17" y="15" width="10" height="1" fill="${color}"/>
      <rect x="3" y="16" width="3" height="1" fill="${color}"/>
      <rect x="9" y="16" width="5" height="1" fill="${color}"/>
      <rect x="17" y="16" width="3" height="1" fill="${color}"/>
      <rect x="23" y="16" width="2" height="1" fill="${color}"/>
      <rect x="27" y="16" width="1" height="1" fill="${color}"/>
      <rect x="3" y="17" width="3" height="1" fill="${color}"/>
      <rect x="9" y="17" width="5" height="1" fill="${color}"/>
      <rect x="17" y="17" width="3" height="1" fill="${color}"/>
      <rect x="23" y="17" width="2" height="1" fill="${color}"/>
      <rect x="27" y="17" width="1" height="1" fill="${color}"/>
      <rect x="3" y="18" width="3" height="1" fill="${color}"/>
      <rect x="9" y="18" width="5" height="1" fill="${color}"/>
      <rect x="17" y="18" width="3" height="1" fill="${color}"/>
      <rect x="23" y="18" width="2" height="1" fill="${color}"/>
      <rect x="27" y="18" width="1" height="1" fill="${color}"/>
      <rect x="2" y="19" width="4" height="1" fill="${color}"/>
      <rect x="9" y="19" width="5" height="1" fill="${color}"/>
      <rect x="17" y="19" width="3" height="1" fill="${color}"/>
      <rect x="23" y="19" width="2" height="1" fill="${color}"/>
      <rect x="27" y="19" width="2" height="1" fill="${color}"/>
      <rect x="1" y="20" width="6" height="1" fill="${color}"/>
      <rect x="9" y="20" width="5" height="1" fill="${color}"/>
      <rect x="17" y="20" width="12" height="1" fill="${color}"/>
      <rect x="2" y="21" width="4" height="1" fill="${color}"/>
      <rect x="9" y="21" width="5" height="1" fill="${color}"/>
      <rect x="17" y="21" width="2" height="1" fill="${color}"/>
      <rect x="21" y="21" width="1" height="1" fill="${color}"/>
      <rect x="23" y="21" width="2" height="1" fill="${color}"/>
      <rect x="28" y="21" width="1" height="1" fill="${color}"/>
      <rect x="3" y="22" width="3" height="1" fill="${color}"/>
      <rect x="9" y="22" width="5" height="1" fill="${color}"/>
      <rect x="17" y="22" width="6" height="1" fill="${color}"/>
      <rect x="25" y="22" width="4" height="1" fill="${color}"/>
      <rect x="3" y="23" width="3" height="1" fill="${color}"/>
      <rect x="9" y="23" width="5" height="1" fill="${color}"/>
      <rect x="17" y="23" width="12" height="1" fill="${color}"/>
      <rect x="4" y="24" width="2" height="1" fill="${color}"/>
      <rect x="9" y="24" width="5" height="1" fill="${color}"/>
      <rect x="17" y="24" width="11" height="1" fill="${color}"/>
      <rect x="4" y="25" width="2" height="1" fill="${color}"/>
      <rect x="9" y="25" width="5" height="1" fill="${color}"/>
      <rect x="17" y="25" width="11" height="1" fill="${color}"/>
      <rect x="5" y="26" width="2" height="1" fill="${color}"/>
      <rect x="15" y="26" width="12" height="1" fill="${color}"/>
      <rect x="9" y="11" width="15" height="1" fill="#ffffff" fill-opacity="0.34"/>
      <rect x="7" y="12" width="18" height="1" fill="#ffffff" fill-opacity="0.34"/>
      <rect x="5" y="13" width="3" height="1" fill="#ffffff" fill-opacity="0.34"/>
      <rect x="11" y="13" width="3" height="1" fill="#ffffff" fill-opacity="0.34"/>
      <rect x="17" y="13" width="9" height="1" fill="#ffffff" fill-opacity="0.34"/>
      <rect x="4" y="14" width="2" height="1" fill="#ffffff" fill-opacity="0.34"/>
      <rect x="18" y="14" width="9" height="1" fill="#ffffff" fill-opacity="0.34"/>
      <rect x="4" y="15" width="2" height="1" fill="#ffffff" fill-opacity="0.34"/>
      <rect x="19" y="15" width="8" height="1" fill="#ffffff" fill-opacity="0.34"/>
      <rect x="3" y="16" width="2" height="1" fill="#ffffff" fill-opacity="0.34"/>
      <rect x="3" y="17" width="2" height="1" fill="#ffffff" fill-opacity="0.34"/>
      <rect x="3" y="23" width="3" height="1" fill="#0f172a" fill-opacity="0.28"/>
      <rect x="9" y="23" width="5" height="1" fill="#0f172a" fill-opacity="0.28"/>
      <rect x="25" y="23" width="4" height="1" fill="#0f172a" fill-opacity="0.28"/>
      <rect x="4" y="24" width="2" height="1" fill="#0f172a" fill-opacity="0.28"/>
      <rect x="9" y="24" width="5" height="1" fill="#0f172a" fill-opacity="0.28"/>
      <rect x="17" y="24" width="11" height="1" fill="#0f172a" fill-opacity="0.28"/>
      <rect x="4" y="25" width="2" height="1" fill="#0f172a" fill-opacity="0.28"/>
      <rect x="9" y="25" width="5" height="1" fill="#0f172a" fill-opacity="0.28"/>
      <rect x="17" y="25" width="11" height="1" fill="#0f172a" fill-opacity="0.28"/>
      <rect x="5" y="26" width="2" height="1" fill="#0f172a" fill-opacity="0.28"/>
      <rect x="15" y="26" width="12" height="1" fill="#0f172a" fill-opacity="0.28"/>
      <rect x="25" y="4" width="2" height="1" fill="#111827"/>
      <rect x="25" y="5" width="2" height="1" fill="#111827"/>
      <rect x="26" y="6" width="1" height="1" fill="#111827"/>
      <rect x="29" y="6" width="2" height="1" fill="#111827"/>
      <rect x="26" y="7" width="1" height="1" fill="#111827"/>
      <rect x="29" y="7" width="2" height="1" fill="#111827"/>
      <rect x="25" y="8" width="1" height="1" fill="#111827"/>
      <rect x="28" y="8" width="1" height="1" fill="#111827"/>
      <rect x="24" y="9" width="1" height="1" fill="#111827"/>
      <rect x="28" y="9" width="1" height="1" fill="#111827"/>
      <rect x="17" y="10" width="8" height="1" fill="#111827"/>
      <rect x="27" y="10" width="1" height="1" fill="#111827"/>
      <rect x="7" y="11" width="2" height="1" fill="#111827"/>
      <rect x="24" y="11" width="1" height="1" fill="#111827"/>
      <rect x="26" y="11" width="1" height="1" fill="#111827"/>
      <rect x="5" y="12" width="2" height="1" fill="#111827"/>
      <rect x="25" y="12" width="1" height="1" fill="#111827"/>
      <rect x="4" y="13" width="1" height="1" fill="#111827"/>
      <rect x="26" y="13" width="1" height="1" fill="#111827"/>
      <rect x="3" y="14" width="1" height="1" fill="#111827"/>
      <rect x="27" y="14" width="1" height="1" fill="#111827"/>
      <rect x="3" y="15" width="1" height="1" fill="#111827"/>
      <rect x="6" y="15" width="3" height="1" fill="#111827"/>
      <rect x="14" y="15" width="3" height="1" fill="#111827"/>
      <rect x="27" y="15" width="1" height="1" fill="#111827"/>
      <rect x="2" y="16" width="1" height="1" fill="#111827"/>
      <rect x="6" y="16" width="3" height="1" fill="#111827"/>
      <rect x="14" y="16" width="3" height="1" fill="#111827"/>
      <rect x="22" y="16" width="1" height="1" fill="#111827"/>
      <rect x="28" y="16" width="1" height="1" fill="#111827"/>
      <rect x="2" y="17" width="1" height="1" fill="#111827"/>
      <rect x="6" y="17" width="3" height="1" fill="#111827"/>
      <rect x="14" y="17" width="3" height="1" fill="#111827"/>
      <rect x="21" y="17" width="2" height="1" fill="#111827"/>
      <rect x="26" y="17" width="1" height="1" fill="#111827"/>
      <rect x="28" y="17" width="1" height="1" fill="#111827"/>
      <rect x="2" y="18" width="1" height="1" fill="#111827"/>
      <rect x="6" y="18" width="3" height="1" fill="#111827"/>
      <rect x="14" y="18" width="3" height="1" fill="#111827"/>
      <rect x="20" y="18" width="3" height="1" fill="#111827"/>
      <rect x="25" y="18" width="2" height="1" fill="#111827"/>
      <rect x="28" y="18" width="1" height="1" fill="#111827"/>
      <rect x="1" y="19" width="1" height="1" fill="#111827"/>
      <rect x="6" y="19" width="3" height="1" fill="#111827"/>
      <rect x="14" y="19" width="3" height="1" fill="#111827"/>
      <rect x="20" y="19" width="2" height="1" fill="#111827"/>
      <rect x="25" y="19" width="1" height="1" fill="#111827"/>
      <rect x="29" y="19" width="1" height="1" fill="#111827"/>
      <rect x="0" y="20" width="1" height="1" fill="#111827"/>
      <rect x="7" y="20" width="2" height="1" fill="#111827"/>
      <rect x="14" y="20" width="3" height="1" fill="#111827"/>
      <rect x="29" y="20" width="1" height="1" fill="#111827"/>
      <rect x="1" y="21" width="1" height="1" fill="#111827"/>
      <rect x="6" y="21" width="3" height="1" fill="#111827"/>
      <rect x="14" y="21" width="3" height="1" fill="#111827"/>
      <rect x="22" y="21" width="1" height="1" fill="#111827"/>
      <rect x="25" y="21" width="1" height="1" fill="#111827"/>
      <rect x="29" y="21" width="1" height="1" fill="#111827"/>
      <rect x="2" y="22" width="1" height="1" fill="#111827"/>
      <rect x="6" y="22" width="3" height="1" fill="#111827"/>
      <rect x="14" y="22" width="3" height="1" fill="#111827"/>
      <rect x="23" y="22" width="2" height="1" fill="#111827"/>
      <rect x="29" y="22" width="1" height="1" fill="#111827"/>
      <rect x="2" y="23" width="1" height="1" fill="#111827"/>
      <rect x="6" y="23" width="3" height="1" fill="#111827"/>
      <rect x="14" y="23" width="3" height="1" fill="#111827"/>
      <rect x="29" y="23" width="1" height="1" fill="#111827"/>
      <rect x="3" y="24" width="1" height="1" fill="#111827"/>
      <rect x="6" y="24" width="3" height="1" fill="#111827"/>
      <rect x="14" y="24" width="3" height="1" fill="#111827"/>
      <rect x="28" y="24" width="1" height="1" fill="#111827"/>
      <rect x="3" y="25" width="1" height="1" fill="#111827"/>
      <rect x="6" y="25" width="3" height="1" fill="#111827"/>
      <rect x="14" y="25" width="3" height="1" fill="#111827"/>
      <rect x="28" y="25" width="1" height="1" fill="#111827"/>
      <rect x="4" y="26" width="1" height="1" fill="#111827"/>
      <rect x="7" y="26" width="8" height="1" fill="#111827"/>
      <rect x="27" y="26" width="1" height="1" fill="#111827"/>
      <rect x="5" y="27" width="22" height="1" fill="#111827"/>
      <rect x="8" y="28" width="2" height="1" fill="#111827"/>
      <rect x="15" y="28" width="2" height="1" fill="#111827"/>
      <rect x="22" y="28" width="2" height="1" fill="#111827"/>
      <rect x="8" y="29" width="2" height="1" fill="#111827"/>
      <rect x="15" y="29" width="2" height="1" fill="#111827"/>
      <rect x="22" y="29" width="2" height="1" fill="#111827"/>
      <rect x="9" y="1" width="4" height="1" fill="#334155"/>
      <rect x="8" y="2" width="1" height="1" fill="#334155"/>
      <rect x="13" y="2" width="1" height="1" fill="#334155"/>
      <rect x="17" y="2" width="4" height="1" fill="#334155"/>
      <rect x="7" y="3" width="1" height="1" fill="#334155"/>
      <rect x="14" y="3" width="1" height="1" fill="#334155"/>
      <rect x="16" y="3" width="1" height="1" fill="#334155"/>
      <rect x="21" y="3" width="1" height="1" fill="#334155"/>
      <rect x="6" y="4" width="1" height="1" fill="#334155"/>
      <rect x="15" y="4" width="2" height="1" fill="#334155"/>
      <rect x="22" y="4" width="1" height="1" fill="#334155"/>
      <rect x="5" y="5" width="1" height="1" fill="#334155"/>
      <rect x="16" y="5" width="1" height="1" fill="#334155"/>
      <rect x="22" y="5" width="1" height="1" fill="#334155"/>
      <rect x="5" y="6" width="1" height="1" fill="#334155"/>
      <rect x="16" y="6" width="1" height="1" fill="#334155"/>
      <rect x="21" y="6" width="1" height="1" fill="#334155"/>
      <rect x="6" y="7" width="1" height="1" fill="#334155"/>
      <rect x="16" y="7" width="1" height="1" fill="#334155"/>
      <rect x="19" y="7" width="2" height="1" fill="#334155"/>
      <rect x="6" y="8" width="1" height="1" fill="#334155"/>
      <rect x="16" y="8" width="3" height="1" fill="#334155"/>
      <rect x="7" y="9" width="2" height="1" fill="#334155"/>
      <rect x="15" y="9" width="1" height="1" fill="#334155"/>
      <rect x="9" y="10" width="8" height="1" fill="#334155"/>
      <rect x="8" y="13" width="3" height="1" fill="#334155"/>
      <rect x="14" y="13" width="3" height="1" fill="#334155"/>
      <rect x="6" y="14" width="4" height="1" fill="#334155"/>
      <rect x="13" y="14" width="4" height="1" fill="#334155"/>
      <rect x="9" y="2" width="4" height="1" fill="#f8fafc" fill-opacity="0.90"/>
      <rect x="8" y="3" width="6" height="1" fill="#f8fafc" fill-opacity="0.90"/>
      <rect x="17" y="3" width="1" height="1" fill="#f8fafc" fill-opacity="0.90"/>
      <rect x="7" y="4" width="3" height="1" fill="#f8fafc" fill-opacity="0.90"/>
      <rect x="11" y="4" width="4" height="1" fill="#f8fafc" fill-opacity="0.90"/>
      <rect x="17" y="4" width="1" height="1" fill="#f8fafc" fill-opacity="0.90"/>
      <rect x="6" y="5" width="3" height="1" fill="#f8fafc" fill-opacity="0.90"/>
      <rect x="12" y="5" width="3" height="1" fill="#f8fafc" fill-opacity="0.90"/>
      <rect x="6" y="6" width="2" height="1" fill="#f8fafc" fill-opacity="0.90"/>
      <rect x="13" y="6" width="2" height="1" fill="#f8fafc" fill-opacity="0.90"/>
      <rect x="7" y="7" width="1" height="1" fill="#f8fafc" fill-opacity="0.90"/>
      <rect x="13" y="7" width="2" height="1" fill="#f8fafc" fill-opacity="0.90"/>
      <rect x="7" y="8" width="1" height="1" fill="#f8fafc" fill-opacity="0.90"/>
      <rect x="13" y="8" width="2" height="1" fill="#f8fafc" fill-opacity="0.90"/>
      <rect x="13" y="9" width="2" height="1" fill="#f8fafc" fill-opacity="0.90"/>
      <rect x="18" y="3" width="3" height="1" fill="#e0f2fe" fill-opacity="0.88"/>
      <rect x="10" y="4" width="1" height="1" fill="#e0f2fe" fill-opacity="0.88"/>
      <rect x="18" y="4" width="3" height="1" fill="#e0f2fe" fill-opacity="0.88"/>
      <rect x="9" y="5" width="2" height="1" fill="#e0f2fe" fill-opacity="0.88"/>
      <rect x="15" y="5" width="1" height="1" fill="#e0f2fe" fill-opacity="0.88"/>
      <rect x="17" y="5" width="3" height="1" fill="#e0f2fe" fill-opacity="0.88"/>
      <rect x="8" y="6" width="4" height="1" fill="#e0f2fe" fill-opacity="0.88"/>
      <rect x="15" y="6" width="1" height="1" fill="#e0f2fe" fill-opacity="0.88"/>
      <rect x="17" y="6" width="1" height="1" fill="#e0f2fe" fill-opacity="0.88"/>
      <rect x="8" y="7" width="3" height="1" fill="#e0f2fe" fill-opacity="0.88"/>
      <rect x="15" y="7" width="1" height="1" fill="#e0f2fe" fill-opacity="0.88"/>
      <rect x="8" y="8" width="2" height="1" fill="#e0f2fe" fill-opacity="0.88"/>
      <rect x="15" y="8" width="1" height="1" fill="#e0f2fe" fill-opacity="0.88"/>
      <rect x="11" y="5" width="1" height="1" fill="#bae6fd" fill-opacity="0.86"/>
      <rect x="20" y="5" width="1" height="1" fill="#bae6fd" fill-opacity="0.86"/>
      <rect x="12" y="6" width="1" height="1" fill="#bae6fd" fill-opacity="0.86"/>
      <rect x="18" y="6" width="1" height="1" fill="#bae6fd" fill-opacity="0.86"/>
      <rect x="11" y="7" width="1" height="1" fill="#bae6fd" fill-opacity="0.86"/>
      <rect x="10" y="8" width="1" height="1" fill="#bae6fd" fill-opacity="0.86"/>
      <rect x="21" y="4" width="1" height="1" fill="#7dd3fc" fill-opacity="0.86"/>
      <rect x="21" y="5" width="1" height="1" fill="#7dd3fc" fill-opacity="0.86"/>
      <rect x="19" y="6" width="2" height="1" fill="#7dd3fc" fill-opacity="0.86"/>
      <rect x="12" y="7" width="1" height="1" fill="#7dd3fc" fill-opacity="0.86"/>
      <rect x="17" y="7" width="2" height="1" fill="#7dd3fc" fill-opacity="0.86"/>
      <rect x="11" y="8" width="2" height="1" fill="#7dd3fc" fill-opacity="0.86"/>
      <rect x="9" y="9" width="4" height="1" fill="#7dd3fc" fill-opacity="0.86"/>
      <rect x="20" y="16" width="2" height="1" fill="#ffffff"/>
      <rect x="25" y="16" width="2" height="1" fill="#ffffff"/>
      <rect x="20" y="17" width="1" height="1" fill="#ffffff"/>
      <rect x="25" y="17" width="1" height="1" fill="#ffffff"/>
      <rect x="22" y="19" width="1" height="1" fill="#e0f2fe"/>
      <rect x="26" y="19" width="1" height="1" fill="#e0f2fe"/>
      <rect x="19" y="21" width="2" height="1" fill="#fda4af" fill-opacity="0.85"/>
      <rect x="26" y="21" width="2" height="1" fill="#fda4af" fill-opacity="0.85"/>
    </svg>`;
  }

  _parseBoardMarkdown(raw) {
    const titleMatch = raw.match(/^#\s*📡\s*Swarm Mesaj Panosu:\s*(.+)$/m);
    const title = titleMatch ? titleMatch[1].trim() : (this.ctx.projName || "Swarm Panosu");
    const metaMatch = raw.match(/\*\*Üye Sayısı:\*\*\s*`(\d+)`\s*·\s*\*\*Toplam Mesaj:\*\*\s*`(\d+)`/);
    const membersCount = metaMatch ? Number(metaMatch[1]) : this.items.length;
    const totalMessages = metaMatch ? Number(metaMatch[2]) : 0;

    // Roster tablosunu ayrıştır (önce [[path|label]] wikilinklerini sadeleştir ki split('|') bozmasın)
    const roster = [];
    const rosterBlock = raw.match(/##\s*👥\s*Sürü Kadrosu \(Roster\)\s*\r?\n+([\s\S]*?)(?=\r?\n---|\r?\n##\s)/);
    if (rosterBlock) {
      for (const rawLine of rosterBlock[1].split(/\r?\n/)) {
        const line = rawLine.replace(/\[\[[^|\]]+\|([^\]]+)\]\]/g, "$1");
        if (!line.startsWith("|") || line.includes(":---") || line.includes("| Ajan |")) continue;
        const cols = line.split("|").map((c) => c.trim()).filter((_, i, arr) => i > 0 && i < arr.length - 1);
        if (cols.length >= 5) {
          const nameRaw = cols[0].replace(/`/g, "").replace(/\s*\(Koordinatör\)/i, "").trim();
          roster.push({
            name: nameRaw,
            role: cols[1].replace(/`/g, "").trim(),
            model: cols[2].replace(/`/g, "").trim(),
            state: cols[3].replace(/`/g, "").trim(),
            msgCount: Number(cols[4]) || 0,
          });
        }
      }
    }

    // Kronolojik mesaj akışını ayrıştır
    const posts = [];
    const screenshots = [];
    const flowMatch = raw.match(/##\s*📜\s*Kronolojik Mesaj Akışı[^\r\n]*\r?\n+([\s\S]*)$/);
    const flowText = flowMatch ? flowMatch[1] : raw;
    const chunks = flowText.split(/\r?\n---\r?\n+/);
    for (const chunk of chunks) {
      const pm = chunk.trim().match(/^###\s*#(\d+)\s*·\s*`([^`]+)`\s*\(([^)]+)\)\s*\r?\n+([\s\S]*)$/);
      if (!pm) continue;
      const bodyRaw = pm[4].trim();
      let kind = "info";
      if (bodyRaw.includes("[!NOTE]")) kind = "brief";
      else if (bodyRaw.includes("[!WARNING]")) kind = "warning";
      const cleanBody = bodyRaw
        .replace(/^>\s*\[!(?:NOTE|INFO|WARNING)\][^\r\n]*\r?\n?/gm, "")
        .replace(/^>\s?/gm, "")
        .replace(/\s*>>\s*/g, "\n")
        .replace(/\s+>\s+/g, "\n")
        .trim();

      const mentions = [];
      const mRe = /@([a-zA-Z0-9_-]+)/g;
      let mm;
      while ((mm = mRe.exec(cleanBody)) !== null) {
        if (!mentions.includes(mm[1]) && mm[1] !== pm[2]) mentions.push(mm[1]);
      }

      for (const line of cleanBody.split(/\r?\n/)) {
        const sm = line.match(/^Screenshot:\s*([^|]+)\|\s*(.+)$/i);
        if (sm) screenshots.push({ sender: pm[2], time: pm[3], path: sm[1].trim(), caption: sm[2].trim() });
      }

      posts.push({
        num: pm[1],
        sender: pm[2],
        mentions,
        time: pm[3],
        kind,
        body: cleanBody,
      });
    }
    return { title, membersCount, totalMessages, roster, posts, screenshots };
  }

  _renderFormattedText(container, text) {
    const parts = text.split(/(@[a-zA-Z0-9_-]+|`[^`]+`)/g);
    for (const part of parts) {
      if (/^@[a-zA-Z0-9_-]+$/.test(part)) {
        container.createSpan({ cls: "si-mention", text: part });
      } else if (/^`[^`]+`$/.test(part)) {
        container.createEl("code", { cls: "si-inline-code", text: part.slice(1, -1) });
      } else {
        container.appendText(part);
      }
    }
  }

  async onOpen() {
    const { contentEl, modalEl } = this;
    modalEl.addClass("si-swarm-modal");
    contentEl.empty();

    let boardData = null;
    if (this.boardFile) {
      const rawBoard = await this.app.vault.cachedRead(this.boardFile);
      boardData = this._parseBoardMarkdown(rawBoard);
    }

    const hdr = contentEl.createDiv({ cls: "si-swarm-hdr" });
    const topRow = hdr.createDiv({ cls: "si-swarm-top-row" });
    topRow.createEl("h3", {
      cls: "si-swarm-h3",
      text: boardData ? boardData.title : `${this.ctx.projName || "Proje"} — Alt Ajanlar`,
    });
    const statusWrap = topRow.createDiv({ cls: "si-swarm-live" });
    statusWrap.createSpan({ cls: "si-live-dot" });
    statusWrap.createSpan({ text: boardData ? "Archived" : `${this.items.length} Alt Ajan` });

    const tabsEl = hdr.createDiv({ cls: "si-swarm-tabs" });
    const tabDefs = boardData
      ? [
          { id: "board", label: "Board", count: boardData.posts.length },
          { id: "members", label: "Members", count: boardData.roster.length || this.items.length },
          { id: "graph", label: "Graph", count: null },
        ]
      : [{ id: "members", label: "Alt Ajanlar", count: this.items.length }];

    const bodyEl = contentEl.createDiv({ cls: "si-swarm-body" });
    const parsedCache = new Map();

    const renderWorkerReader = async (container, idx) => {
      const item = this.items[idx];
      if (!item || !item.file) return;
      container.empty();
      const vHdr = container.createDiv({ cls: "si-swarm-vhdr" });
      const backBtn = vHdr.createEl("button", { cls: "si-swarm-open-btn", text: "← Kadroya Dön" });
      backBtn.addEventListener("click", () => {
        this.selectedIdx = -1;
        void renderBody();
      });
      vHdr.createDiv({ cls: "si-swarm-vtitle", text: item.label });
      const openBtn = vHdr.createEl("button", { cls: "si-swarm-open-btn", text: "Obsidian Notunu Aç" });
      openBtn.addEventListener("click", () => {
        this.close();
        this.onOpenFile(item.file);
      });

      let raw = parsedCache.get(item.file.path);
      if (raw == null) {
        raw = await this.app.vault.cachedRead(item.file);
        parsedCache.set(item.file.path, raw);
      }

      const stream = container.createDiv({ cls: "si-swarm-stream" });
      const blocks = raw.split(/\r?\n---\r?\n+/).slice(1);
      for (const blk of blocks) {
        const trimmed = blk.trim();
        if (!trimmed) continue;
        const mTurn = trimmed.match(/^##\s+([^\n]+)\r?\n+([\s\S]*)$/);
        if (!mTurn) continue;
        const heading = mTurn[1].trim();
        let body = mTurn[2].trim();
        const isUser = heading.includes("KULLANICI");

        const bubble = stream.createDiv({ cls: `si-swarm-msg ${isUser ? "is-user" : "is-agent"}` });
        bubble.createDiv({ cls: "si-swarm-msg-hdr", text: heading });

        const noteMatch = body.match(/^(> \[!NOTE\][^\n]*\n(?:>.*\n?)*)/m);
        if (noteMatch) {
          const det = bubble.createEl("details", { cls: "si-swarm-details" });
          det.createEl("summary", { text: "Düşünme / Araç Süreci" });
          det.createEl("pre", { cls: "si-swarm-pre", text: noteMatch[1].replace(/^>\s?/gm, "") });
          body = body.replace(noteMatch[1], "").trim();
        }
        if (body) bubble.createDiv({ cls: "si-swarm-msg-body", text: body });
      }
    };

    const renderBody = async () => {
      tabsEl.querySelectorAll(".si-swarm-tab").forEach((b) => {
        b.toggleClass("is-active", b.dataset.tab === this.activeTab);
      });
      bodyEl.empty();

      if (this.activeTab === "board" && boardData) {
        const wrap = bodyEl.createDiv({ cls: "si-board-wrap" });

        // Antigravity Swarm Search + Filter Bar
        const searchRow = wrap.createDiv({ cls: "si-search-row" });
        const searchInp = searchRow.createEl("input", {
          cls: "si-search-input",
          attr: { type: "text", placeholder: "Search", value: this.searchQuery },
        });
        searchInp.addEventListener("input", () => {
          this.searchQuery = searchInp.value;
          renderPosts();
        });

        const filterSelect = searchRow.createEl("select", { cls: "si-filter-select" });
        const senders = ["ALL", ...new Set(boardData.posts.map((p) => p.sender))];
        for (const s of senders) {
          const opt = filterSelect.createEl("option", {
            value: s,
            text: s === "ALL" ? "Tümü" : `@${s}`,
          });
          if (this.boardFilter === s) opt.selected = true;
        }
        filterSelect.addEventListener("change", () => {
          this.boardFilter = filterSelect.value;
          renderPosts();
        });

        const feed = wrap.createDiv({ cls: "si-board-feed" });
        const renderPosts = () => {
          feed.empty();
          const q = this.searchQuery.trim().toLowerCase();
          const filtered = boardData.posts.filter((p) => {
            if (this.boardFilter !== "ALL" && p.sender !== this.boardFilter) return false;
            if (q && !p.body.toLowerCase().includes(q) && !p.sender.toLowerCase().includes(q)) return false;
            return true;
          });

          for (const p of filtered) {
            const row = feed.createDiv({ cls: "si-ag-post" });
            const avatar = row.createDiv({ cls: "si-ag-avatar" });
            this._appendPixelBee(avatar, p.sender, 24);

            const main = row.createDiv({ cls: "si-ag-main" });
            const ph = main.createDiv({ cls: "si-ag-post-hdr" });
            const route = ph.createDiv({ cls: "si-ag-route" });
            route.createSpan({ cls: "si-ag-sender", text: `@${p.sender}` });
            if (p.mentions.length > 0) {
              route.createSpan({ cls: "si-ag-arrow", text: " → " });
              route.createSpan({
                cls: "si-ag-targets",
                text: p.mentions.map((m) => `@${m}`).join(" "),
              });
            }
            const rightMeta = ph.createDiv({ cls: "si-ag-meta" });
            rightMeta.createSpan({ text: `#${p.num} · ${p.time.split(" ").pop()}` });

            const pb = main.createDiv({ cls: "si-ag-body" });
            const lines = p.body.split(/\r?\n/).filter((l) => l.trim());
            const isLong = p.body.length > 260 || lines.length > 4;
            if (isLong) {
              const previewText = lines.slice(0, 3).join("\n").slice(0, 240);
              const prevEl = pb.createDiv({ cls: "si-ag-preview" });
              this._renderFormattedText(prevEl, previewText + (previewText.length < p.body.length ? "…" : ""));
              const fullEl = pb.createDiv({ cls: "si-ag-full", attr: { style: "display:none" } });
              this._renderFormattedText(fullEl, p.body);
              const toggle = main.createSpan({ cls: "si-ag-more", text: "Devamını göster" });
              toggle.addEventListener("click", () => {
                const open = fullEl.style.display === "none";
                fullEl.style.display = open ? "block" : "none";
                prevEl.style.display = open ? "none" : "block";
                toggle.setText(open ? "Küçült" : "Devamını göster");
              });
            } else {
              this._renderFormattedText(pb, p.body);
            }
          }
        };
        renderPosts();
        return;
      }

      if (this.activeTab === "graph" && boardData) {
        const gw = bodyEl.createDiv({ cls: "si-graph-wrap" });
        const totalPosts = boardData.posts.length;
        if (this.graphStep == null || this.graphStep > totalPosts) this.graphStep = totalPosts;
        let hideInactive = false;
        let playTimer = null;

        // Antigravity Timeline Scrubber Bar
        const scrubRow = gw.createDiv({ cls: "si-scrub-row" });
        const btnFirst = scrubRow.createEl("button", { cls: "si-scrub-btn", text: "|◀" });
        const btnPrev = scrubRow.createEl("button", { cls: "si-scrub-btn", text: "◀" });
        const btnPlay = scrubRow.createEl("button", { cls: "si-scrub-btn", text: "▶" });
        const slider = scrubRow.createEl("input", {
          cls: "si-scrub-slider",
          attr: { type: "range", min: "1", max: String(Math.max(1, totalPosts)), value: String(this.graphStep) },
        });
        const stepLbl = scrubRow.createSpan({ cls: "si-scrub-live", text: `${this.graphStep}/${totalPosts}` });

        const subRow = gw.createDiv({ cls: "si-graph-subrow" });
        subRow.createSpan({ cls: "si-graph-posts-lbl", text: `${totalPosts} posts` });
        const hideWrap = subRow.createEl("label", { cls: "si-hide-toggle" });
        const hideChk = hideWrap.createEl("input", { attr: { type: "checkbox" } });
        hideWrap.createSpan({ text: "Hide inactive" });

        const canvas = gw.createDiv({ cls: "si-graph-canvas" });
        const legend = gw.createDiv({ cls: "si-graph-legend" });
        legend.innerHTML = `<span>──▶ @mention, width = count</span><span>·</span><span>- - ▶ via @all</span><span>·</span><span>◌ posted with no mention</span>`;

        const stopPlay = () => {
          if (playTimer) {
            clearInterval(playTimer);
            playTimer = null;
            btnPlay.setText("▶");
          }
        };

        const drawGraph = () => {
          const slice = boardData.posts.slice(0, this.graphStep);
          stepLbl.setText(`${this.graphStep}/${totalPosts}`);
          slider.value = String(this.graphStep);

          const edges = new Map();
          const activeSet = new Set();
          const lastPost = slice[slice.length - 1];
          const allNodes = new Set(boardData.roster.map((m) => m.name));
          for (const p of slice) {
            allNodes.add(p.sender);
            activeSet.add(p.sender);
            for (const t of p.mentions) {
              allNodes.add(t);
              activeSet.add(t);
              const k = `${p.sender}→${t}`;
              edges.set(k, (edges.get(k) || 0) + 1);
            }
          }

          const nodes = [...allNodes].filter((n) => !hideInactive || activeSet.has(n));
          const cx = 430;
          const cy = 260;
          const rx = 310;
          const ry = 195;
          const pos = new Map();
          const coordIdx = nodes.findIndex((n) => n.toLowerCase() === "coordinator");
          const others = nodes.filter((_, i) => i !== coordIdx);
          if (coordIdx >= 0) pos.set(nodes[coordIdx], { x: cx, y: cy });
          others.forEach((n, idx) => {
            const ang = (2 * Math.PI * idx) / Math.max(1, others.length) - Math.PI / 2;
            pos.set(n, {
              x: Math.round(cx + rx * Math.cos(ang)),
              y: Math.round(cy + ry * Math.sin(ang)),
            });
          });

          let svg = `<svg viewBox="0 0 860 520" class="si-graph-svg">`;
          svg += `<defs><marker id="si-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#94a3b8"/></marker></defs>`;

          for (const [k, cnt] of edges.entries()) {
            const [from, to] = k.split("→");
            const a = pos.get(from);
            const b = pos.get(to);
            if (!a || !b || from === to) continue;
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const dist = Math.hypot(dx, dy) || 1;
            const sx = a.x + (dx / dist) * 44;
            const sy = a.y + (dy / dist) * 18;
            const ex = b.x - (dx / dist) * 48;
            const ey = b.y - (dy / dist) * 20;
            const nx = -dy / dist;
            const ny = dx / dist;
            const curve = 28;
            const mx = (sx + ex) / 2 + nx * curve;
            const my = (sy + ey) / 2 + ny * curve;
            const isLatest = lastPost && lastPost.sender === from && lastPost.mentions.includes(to);
            const strokeCol = isLatest ? "#f8fafc" : "#64748b";
            const sw = Math.min(3.2, 1.1 + cnt * 0.35);
            svg += `<path class="si-graph-edge" data-from="${from}" data-to="${to}" d="M ${sx} ${sy} Q ${mx} ${my} ${ex} ${ey}" fill="none" stroke="${strokeCol}" stroke-width="${sw}" marker-end="url(#si-arrow)" opacity="${isLatest ? 0.95 : 0.45}"/>`;
            const lx = (sx + 2 * mx + ex) / 4;
            const ly = (sy + 2 * my + ey) / 4;
            svg += `<text class="si-graph-lbl" data-from="${from}" data-to="${to}" x="${lx}" y="${ly}" text-anchor="middle" fill="#cbd5e1" font-size="10">${cnt}</text>`;
          }

          for (const n of nodes) {
            const p = pos.get(n);
            const col = this._agentColor(n);
            const w = Math.max(98, n.length * 7.2 + 28);
            const isActive = lastPost && (lastPost.sender === n || lastPost.mentions.includes(n));
            const borderCol = isActive ? "#e2e8f0" : "#3f4451";
            svg += `<g class="si-graph-node" data-node="${n}">`;
            svg += `<rect x="${p.x - w / 2}" y="${p.y - 16}" width="${w}" height="32" rx="16" fill="#13151a" stroke="${borderCol}" stroke-width="${isActive ? 1.8 : 1.2}"/>`;
            svg += `<circle cx="${p.x - w / 2 + 14}" cy="${p.y}" r="4" fill="${col}"/>`;
            svg += `<text x="${p.x + 6}" y="${p.y + 4}" text-anchor="middle" fill="#f1f5f9" font-size="11.5" font-weight="500">${n}</text>`;
            svg += `</g>`;
          }
          svg += `</svg>`;
          canvas.innerHTML = svg;
          const allEdges = canvas.querySelectorAll(".si-graph-edge");
          const allLbls = canvas.querySelectorAll(".si-graph-lbl");
          canvas.querySelectorAll(".si-graph-node").forEach((el) => {
            const nodeName = el.getAttribute("data-node");
            el.addEventListener("mouseenter", () => {
              allEdges.forEach((ed) => {
                const hit = ed.getAttribute("data-from") === nodeName || ed.getAttribute("data-to") === nodeName;
                ed.setAttribute("opacity", hit ? "0.95" : "0.1");
              });
              allLbls.forEach((lb) => {
                const hit = lb.getAttribute("data-from") === nodeName || lb.getAttribute("data-to") === nodeName;
                lb.setAttribute("opacity", hit ? "1" : "0.15");
              });
            });
            el.addEventListener("mouseleave", () => {
              allEdges.forEach((ed) => ed.setAttribute("opacity", "0.5"));
              allLbls.forEach((lb) => lb.setAttribute("opacity", "1"));
            });
            const wIdx = this.items.findIndex((it) => it.file && it.file.basename.toLowerCase() === String(nodeName).toLowerCase());
            if (wIdx >= 0) {
              el.style.cursor = "pointer";
              el.addEventListener("click", () => {
                stopPlay();
                this.activeTab = "members";
                this.selectedIdx = wIdx;
                void renderBody();
              });
            }
          });
        };

        btnFirst.addEventListener("click", () => { stopPlay(); this.graphStep = 1; drawGraph(); });
        btnPrev.addEventListener("click", () => { stopPlay(); this.graphStep = Math.max(1, this.graphStep - 1); drawGraph(); });
        btnPlay.addEventListener("click", () => {
          if (playTimer) { stopPlay(); return; }
          if (this.graphStep >= totalPosts) this.graphStep = 1;
          btnPlay.setText("⏸");
          playTimer = setInterval(() => {
            if (this.graphStep >= totalPosts) { stopPlay(); return; }
            this.graphStep++;
            drawGraph();
          }, 450);
        });
        slider.addEventListener("input", () => { stopPlay(); this.graphStep = Number(slider.value); drawGraph(); });
        hideChk.addEventListener("change", () => { hideInactive = hideChk.checked; drawGraph(); });

        drawGraph();
        return;
      }

      // Members / Workers tab
      if (this.selectedIdx >= 0 && this.selectedIdx < this.items.length) {
        const reader = bodyEl.createDiv({ cls: "si-swarm-viewer" });
        await renderWorkerReader(reader, this.selectedIdx);
        return;
      }

      const mw = bodyEl.createDiv({ cls: "si-ov-wrap" });
      if (boardData && boardData.roster.length > 0) {
        const grid = mw.createDiv({ cls: "si-ov-grid" });
        for (const m of boardData.roster) {
          const mc = grid.createDiv({ cls: "si-ov-member" });
          const top = mc.createDiv({ cls: "si-ov-member-top" });
          const left = top.createDiv({ cls: "si-ag-route" });
          const av = left.createSpan({ cls: "si-ag-avatar-sm" });
          this._appendPixelBee(av, m.name, 18);
          left.createSpan({ cls: "si-ov-member-name", text: `@${m.name}` });
          const displayState = m.state.toUpperCase() === "RUNNING" ? "DONE" : m.state;
          top.createSpan({ cls: `si-state-pill is-${displayState.toLowerCase()}`, text: displayState });
          mc.createDiv({ cls: "si-ov-member-model", text: m.model || "-" });
          mc.createDiv({ cls: "si-ov-member-foot", text: `${m.role} · ${m.msgCount} mesaj` });

          const workerIdx = this.items.findIndex(
            (it) => it.file && it.file.basename.toLowerCase() === m.name.toLowerCase()
          );
          if (workerIdx >= 0) {
            mc.addClass("is-clickable");
            mc.addEventListener("click", () => {
              this.selectedIdx = workerIdx;
              void renderBody();
            });
          }
        }
      } else {
        const grid = mw.createDiv({ cls: "si-ov-grid" });
        this.items.forEach((item, idx) => {
          const mc = grid.createDiv({ cls: "si-ov-member is-clickable" });
          const top = mc.createDiv({ cls: "si-ov-member-top" });
          top.createSpan({ cls: "si-ov-member-name", text: `#${String(idx + 1).padStart(2, "0")}` });
          top.createSpan({ cls: "si-state-pill", text: item.isWorker ? "Worker" : "Subagent" });
          mc.createDiv({ cls: "si-swarm-card-title", text: item.label });
          mc.addEventListener("click", () => {
            this.selectedIdx = idx;
            void renderBody();
          });
        });
      }
    };

    for (const td of tabDefs) {
      const btn = tabsEl.createEl("button", {
        cls: "si-swarm-tab",
        attr: { "data-tab": td.id },
      });
      btn.createSpan({ text: td.label });
      if (td.count !== null) {
        btn.createSpan({ cls: "si-tab-cnt", text: `\u00A0${td.count}` });
      }
      btn.addEventListener("click", () => {
        this.activeTab = td.id;
        this.selectedIdx = -1;
        void renderBody();
      });
    }

    await renderBody();
  }

  onClose() {
    this.contentEl.empty();
  }
}

module.exports = class SessionInspectorPlugin extends Plugin {
  async onload() {
    this.collapsed = {
      subagents: true,
      btw: true,
      artifacts: true,
      goals: true,
      files: true,
      uploads: true,
    };
    this.showAll = {
      subagents: false,
      btw: false,
      artifacts: false,
      goals: false,
      files: false,
      uploads: false,
    };
    this.minimized = false;
    this.hiddenByUser = false;
    this.panelEl = null;
    this._refreshSeq = 0;
    const savedZoom = Number(window.localStorage?.getItem("si-chat-zoom") || "100");
    this.chatZoom = Number.isFinite(savedZoom) && savedZoom >= 60 && savedZoom <= 180 ? savedZoom : 100;

    this.registerDomEvent(document, "wheel", (e) => {
      if (!e.ctrlKey) return;
      const target = e.target;
      if (!(target instanceof HTMLElement)) return;
      if (!target.closest(".markdown-preview-view, .cm-scroller")) return;
      e.preventDefault();
      e.stopPropagation();
      const delta = e.deltaY < 0 ? 10 : -10;
      this._setChatZoom(this.chatZoom + delta);
    }, { passive: false, capture: true });

    if (typeof this.registerHoverLinkSource === "function") {
      this.registerHoverLinkSource(HOVER_SOURCE_ID, {
        display: "Oturum Müfettişi",
        defaultMod: false,
      });
    }

    this.addRibbonIcon("panel-right", "Oturum Müfettişini Aç/Kapat", () => {
      this.hiddenByUser = !this.hiddenByUser;
      this.refresh();
    });

    this.addCommand({
      id: "toggle-session-inspector",
      name: "Oturum Müfettişini Aç / Kapat",
      callback: () => {
        this.hiddenByUser = !this.hiddenByUser;
        this.refresh();
      },
    });

    this.registerEvent(
      this.app.workspace.on("active-leaf-change", () => {
        this.refresh();
        this._enhanceVideoViews();
      })
    );
    this.registerEvent(
      this.app.workspace.on("layout-change", () => {
        this.refresh();
        this._enhanceVideoViews();
      })
    );
    this.registerEvent(
      this.app.vault.on("modify", (file) => {
        const active = this.app.workspace.getActiveFile();
        if (active && file.path === active.path) {
          this.refresh();
        }
      })
    );

    this.app.workspace.onLayoutReady(() => {
      // Eski sabit sağ panel yaprağı kaldıysa kapat
      this.app.workspace.detachLeavesOfType("session-inspector-view");
      this.refresh();
      this._enhanceVideoViews();
    });
  }

  onunload() {
    this._removePanel();
  }

  _removePanel() {
    document.body.classList.remove("si-panel-open");
    if (this.panelEl && this.panelEl.parentNode) {
      this.panelEl.parentNode.removeChild(this.panelEl);
    }
    this.panelEl = null;
  }

  _ensurePanel() {
    if (!this.panelEl) {
      document.querySelectorAll(".si-floating").forEach((el) => el.remove());
      this.panelEl = document.body.createDiv({ cls: "si-floating" });
    }
    return this.panelEl;
  }

  async refresh() {
    const seq = ++this._refreshSeq;
    if (this.hiddenByUser) {
      this._removePanel();
      return;
    }

    // Sadece aktif sekme bir .md dosyasıysa göster; DevLog/AI Kokpit/Repolar gibi görünümlerde gizle
    const activeLeaf = this.app.workspace.activeLeaf;
    const activeFile = this.app.workspace.getActiveFile();
    const isMarkdownView = activeLeaf?.view?.getViewType?.() === "markdown";

    if (!activeFile || activeFile.extension !== "md" || !isMarkdownView) {
      this._removePanel();
      return;
    }

    const content = await this.app.vault.cachedRead(activeFile);
    if (seq !== this._refreshSeq) return;
    const ctx = this._extractContext(activeFile, content);

    const subagents = this._collectSubagents(ctx);
    const boardFile = this._findSwarmBoard(ctx);
    const sideQuestions = this._collectSideQuestions(ctx);
    const artifacts = this._collectArtifacts(ctx, content);
    const goals = await this._collectGoals(ctx, content);
    if (seq !== this._refreshSeq) return;
    const changedFiles = this._collectChangedFiles(content);
    const uploads = this._collectUploads(ctx, content);

    const panel = this._ensurePanel();
    panel.empty();
    panel.toggleClass("si-minimized", this.minimized);
    document.body.classList.toggle("si-panel-open", !this.minimized);

    const hdr = panel.createDiv({ cls: "si-header" });
    hdr.createSpan({ cls: "si-title", text: "Genel Bakış" });

    const actions = hdr.createDiv({ cls: "si-hdr-actions" });
    actions.createSpan({
      cls: "si-meta-pill",
      text: ctx.projName || activeFile.basename,
      attr: { title: `${ctx.projName || ""} ${ctx.cidShort ? `[${ctx.cidShort}]` : ""}`.trim() },
    });
    this._applyChatZoom();

    const minBtn = actions.createSpan({
      cls: "si-btn",
      text: this.minimized ? "▢" : "–",
      attr: { title: this.minimized ? "Genişlet" : "Küçült" },
    });
    minBtn.addEventListener("click", () => {
      this.minimized = !this.minimized;
      this.refresh();
    });

    const closeBtn = actions.createSpan({
      cls: "si-btn",
      text: "×",
      attr: { title: "Gizle" },
    });
    closeBtn.addEventListener("click", () => {
      this.hiddenByUser = true;
      this.refresh();
    });

    if (this.minimized) return;

    const body = panel.createDiv({ cls: "si-body" });

    this._renderSection(body, "subagents", "Alt ajanlar", subagents, (item) => ({
      icon: item.isDone ? "✓" : "⊘",
      iconCls: item.isDone ? "si-icon-done" : "si-icon-pending",
      label: item.label,
      hoverPath: item.file ? item.file.path : null,
      onClick: () => this._openFile(item.file),
    }), (subagents.length > 0 || boardFile) ? {
      label: boardFile ? "Swarm Panosu" : "Okuyucu",
      onClick: () => new SwarmBoardModal(this.app, ctx, subagents, (f) => this._openFile(f), boardFile).open(),
    } : null);

    this._renderSection(body, "btw", "Yan sorular", sideQuestions, (item) => ({
      icon: "💬",
      iconCls: "si-icon-art",
      label: item.label,
      sub: "/btw",
      hoverPath: item.file ? item.file.path : null,
      onClick: () => this._openFile(item.file),
    }));

    this._renderSection(body, "artifacts", "Artifactlar", artifacts, (item) => ({
      icon: "📄",
      iconCls: "si-icon-art",
      label: item.label,
      hoverPath: item.file ? item.file.path : null,
      onClick: () => this._openFile(item.file),
    }));

    this._renderSection(body, "goals", "Hedefler", goals, (item) => ({
      icon: item.done ? "✓" : "○",
      iconCls: item.done ? "si-icon-done" : "si-icon-pending",
      label: item.label,
      hoverPath: item.file ? item.file.path : null,
      onClick: () => {
        if (item.file) this._openFile(item.file);
      },
    }));

    this._renderSection(body, "files", "Değiştirilen dosyalar", changedFiles, (item) => ({
      icon: this._fileIcon(item.name),
      iconCls: "si-icon-art",
      label: item.name,
      sub: item.dir,
      hoverPath: item.vaultFile ? item.vaultFile.path : null,
      onClick: () => {
        if (item.vaultFile) this._openFile(item.vaultFile);
        else if (navigator.clipboard) navigator.clipboard.writeText(item.fullPath);
      },
    }));

    this._renderSection(body, "uploads", "Yüklemeler", uploads, (item) => ({
      icon: "🖼",
      iconCls: "si-icon-pending",
      label: item.label,
      hoverPath: item.file ? item.file.path : null,
      onClick: () => {
        if (item.file) this._openFile(item.file);
      },
    }));
  }

  _extractContext(file, content) {
    const parts = file.path.split("/");
    let projName = null;
    let projPrefix = null;
    const cats = ["games", "apps", "tools", "extensions", "other"];
    if (parts.length >= 3 && parts[0] === "projects" && cats.includes(parts[1])) {
      projName = parts[2];
      projPrefix = `projects/${parts[1]}/${parts[2]}`;
    } else if (parts.length >= 2 && parts[0] === "projects") {
      projName = parts[1];
      projPrefix = `projects/${parts[1]}`;
    } else if (parts.length >= 2 && parts[0] === "Genel_Sohbetler") {
      projName = "Genel_Sohbetler";
      projPrefix = "Genel_Sohbetler";
    }
    let cidShort = null;
    let fullCid = null;
    const cidCandidates = [];
    const mId = content.match(/\*\*Oturum Kimliği \(ID\):\*\*\s*`([^`]+)`/);
    if (mId) {
      fullCid = mId[1].trim();
    }
    const mName = file.basename.match(/\[(?:[A-Za-z]+_)?([A-Za-z0-9_-]{6,12})\]$/);
    if (mName) {
      cidShort = mName[1];
      cidCandidates.push(cidShort);
    }
    if (fullCid) {
      const head8 = fullCid.slice(0, 8);
      const tail8 = fullCid.slice(-8);
      if (!cidShort) cidShort = fullCid.startsWith("ses_") ? tail8 : head8;
      for (const c of [head8, tail8, fullCid]) {
        if (c && !cidCandidates.includes(c)) cidCandidates.push(c);
      }
    }
    const mSubPath = file.path.match(/\/(?:subagents|swarm)\/([^/]+)\//i);
    if (mSubPath && !cidCandidates.includes(mSubPath[1])) {
      cidCandidates.push(mSubPath[1]);
    }
    return { file, projName, projPrefix, cidShort, fullCid, cidCandidates };
  }

  _findSwarmBoard(ctx) {
    const candidates = ctx.cidCandidates && ctx.cidCandidates.length ? ctx.cidCandidates : (ctx.cidShort ? [ctx.cidShort] : []);
    if (!ctx.projPrefix || !candidates.length) return null;
    for (const c of candidates) {
      const f = this.app.vault.getAbstractFileByPath(`${ctx.projPrefix}/swarm/${c}/swarm_board.md`);
      if (f instanceof TFile) return f;
    }
    return null;
  }

  _collectSubagents(ctx) {
    const items = [];
    const seen = new Set();
    const candidates = ctx.cidCandidates && ctx.cidCandidates.length ? ctx.cidCandidates : (ctx.cidShort ? [ctx.cidShort] : []);
    if (!ctx.projPrefix || !candidates.length) return items;
    const prefixes = [];
    for (const c of candidates) {
      prefixes.push(`${ctx.projPrefix}/swarm/${c}/workers/`);
      prefixes.push(`${ctx.projPrefix}/subagents/${c}/`);
    }
    for (const f of this.app.vault.getMarkdownFiles()) {
      if (f.basename.toLowerCase() === "readme") continue;
      if (/^\d+-btw_/i.test(f.basename)) continue;
      if (prefixes.some((p) => f.path.startsWith(p)) && !seen.has(f.path)) {
        seen.add(f.path);
        const isWorker = f.path.includes("/workers/");
        const cleanLabel = f.basename.replace(/^\d+-(?:btw_)?/, "").replace(/_/g, " ").trim();
        items.push({
          label: cleanLabel || f.basename,
          file: f,
          isWorker,
          isDone: true,
        });
      }
    }
    items.sort((a, b) => a.file.basename.localeCompare(b.file.basename));
    return items;
  }

  _collectSideQuestions(ctx) {
    const items = [];
    const seen = new Set();
    const candidates = ctx.cidCandidates && ctx.cidCandidates.length ? ctx.cidCandidates : (ctx.cidShort ? [ctx.cidShort] : []);
    if (!ctx.projPrefix || !candidates.length) return items;
    const prefixes = candidates.map((c) => `${ctx.projPrefix}/subagents/${c}/`);
    for (const f of this.app.vault.getMarkdownFiles()) {
      if (f.basename.toLowerCase() === "readme") continue;
      if (!/^\d+-btw_/i.test(f.basename)) continue;
      if (prefixes.some((p) => f.path.startsWith(p)) && !seen.has(f.path)) {
        seen.add(f.path);
        const rawTitle = f.basename.replace(/^\d+-btw_/i, "").replace(/_/g, " ").trim();
        const label = rawTitle ? rawTitle.charAt(0).toUpperCase() + rawTitle.slice(1) : f.basename;
        items.push({ label, file: f });
      }
    }
    items.sort((a, b) => a.file.basename.localeCompare(b.file.basename));
    return items;
  }

  _collectArtifacts(ctx, content) {
    const items = [];
    const seen = new Set();
    if (!ctx.projPrefix) return items;

    const addArtifactFile = (file) => {
      if (file instanceof TFile && !seen.has(file.path)) {
        seen.add(file.path);
        items.push({ label: file.basename.replace(/_/g, " "), file });
      }
    };

    const linkRe = /\[\[[^\]]*artifacts\/([^|\]]+?)(?:\|[^\]]+)?\]\]/g;
    let m;
    while ((m = linkRe.exec(content)) !== null) {
      const targetName = m[1].trim().replace(/\.md$/i, "");
      const targetPath = `${ctx.projPrefix}/artifacts/${targetName}.md`;
      addArtifactFile(this.app.vault.getAbstractFileByPath(targetPath));
    }

    const mdPathRe = /artifacts\/([^/\s)\]`"']+\.md)/gi;
    while ((m = mdPathRe.exec(content)) !== null) {
      const targetPath = `${ctx.projPrefix}/artifacts/${m[1].trim()}`;
      addArtifactFile(this.app.vault.getAbstractFileByPath(targetPath));
    }

    if (ctx.fullCid) {
      const brainRe = new RegExp(`brain[\\\\/]${ctx.fullCid.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[\\\\/]([^\\\\/\\s)\\]\`"']+\\.md)`, "gi");
      const allArt = this.app.vault.getMarkdownFiles().filter((f) => f.path.startsWith(`${ctx.projPrefix}/artifacts/`));
      while ((m = brainRe.exec(content)) !== null) {
        const stem = m[1].replace(/\.md$/i, "").toLowerCase();
        const exact = this.app.vault.getAbstractFileByPath(`${ctx.projPrefix}/artifacts/${m[1]}`);
        if (exact) {
          addArtifactFile(exact);
        } else {
          for (const af of allArt) {
            if (af.basename.toLowerCase() === stem) addArtifactFile(af);
          }
        }
      }
    }
    return items;
  }

  async _collectGoals(ctx, content) {
    const goals = [];
    const seen = new Set();
    const turnRe = /## ◈ KULLANICI \[[^\]]+\]\s*\n+([\s\S]*?)(?=\n---|\n## ✦|$)/g;
    let m;
    while ((m = turnRe.exec(content)) !== null) {
      const block = m[1];
      if (!/(?:^|\s)\/goal\b/i.test(block)) continue;
      const afterPos = m.index + m[0].length;
      const tail = content.slice(afterPos, afterPos + 4000);
      const hasReply = /## ✦ /.test(tail);
      const isCancelled = /<!--\s*GOAL_CANCELLED\s*-->/.test(tail);
      const isComplete = /<!--\s*GOAL_COMPLETE\s*-->/.test(tail) || (hasReply && !isCancelled);

      const cleanLine = block
        .replace(/\/goal\b/gi, "")
        .replace(/^>.*$/gm, "")
        .replace(/\s+/g, " ")
        .trim();
      const label = cleanLine || "/goal";
      if (!seen.has(label)) {
        seen.add(label);
        goals.push({ done: isComplete, label, file: ctx.file });
      }
    }
    return goals;
  }

  _fileIcon(name) {
    const ext = (name.split(".").pop() || "").toLowerCase();
    if (ext === "py") return "🐍";
    if (ext === "ts" || ext === "js") return "📜";
    if (ext === "gd" || ext === "tscn") return "🎮";
    if (ext === "md") return "📝";
    return "📄";
  }

  _collectChangedFiles(content) {
    const items = [];
    const seen = new Set();
    const gitBlocks = [];
    const gitSecRe = /#{3,4} (?:🟢 Oluşturulan Dosyalar|🟡 Değiştirilen Dosyalar|🔴 Silinen Dosyalar)[^\r\n]*\r?\n([\s\S]*?)(?=\r?\n> ####|\r?\n> ###|\r?\n### |\r?\n## |\r?\n> \[!|\r?\n> ---|$)/g;
    let gm;
    while ((gm = gitSecRe.exec(content)) !== null) {
      gitBlocks.push(gm[1]);
    }
    const mChanged = !gitBlocks.length ? content.match(/#{3,4} 📝 Değiştirilen \/ Oluşturulan Dosyalar[^\r\n]*\r?\n([\s\S]*?)(?=\r?\n> ###|\r?\n### |\r?\n## |\r?\n> \[!|\r?\n> ---|$)/) : null;
    const mLegacy = !gitBlocks.length && !mChanged ? content.match(/#{3,4} 📁 Dokunulan Dosyalar[^\r\n]*\r?\n([\s\S]*?)(?=\r?\n> ###|\r?\n### |\r?\n## |\r?\n> \[!|\r?\n> ---|$)/) : null;
    const searchArea = gitBlocks.length ? gitBlocks.join("\n") : (mChanged ? mChanged[1] : (mLegacy ? mLegacy[1] : ""));
    const lineRe = /^>\s*-\s*(?:.*→\s*)?(?:`[+M-]`\s*)?`([^`]+)`\s*$/;
    for (const rawLine of searchArea.split(/\r?\n/)) {
      const m = rawLine.match(lineRe);
      if (!m) continue;
      const fullPath = m[1].trim().replace(/\\/g, "/");
      if (!fullPath || seen.has(fullPath)) continue;
      if (mLegacy && (
        fullPath.includes("/.gemini/config/skills/") ||
        fullPath.includes("/.gemini/antigravity/mcp/") ||
        fullPath.includes("/.system_generated/")
      )) continue;
      seen.add(fullPath);
      const parts = fullPath.split("/");
      const name = parts.pop() || fullPath;
      const dir = parts.join("/");
      const relObs = fullPath.includes("/obsidian/") ? fullPath.split("/obsidian/")[1] : null;
      const vaultFile = relObs ? this.app.vault.getAbstractFileByPath(relObs) : null;
      items.push({ name, dir, fullPath, vaultFile: vaultFile instanceof TFile ? vaultFile : null });
    }
    return items;
  }

  _collectUploads(ctx, content) {
    const items = [];
    const seen = new Set();
    const imgRe = /!\[\[[^\]]*?(media\/(?:user_uploaded\/)?([^|\]]+))(?:\|[^\]]+)?\]\]|!\[[^\]]*\]\(([^)\n]*media\/(?:user_uploaded\/)?([^/)\n]+))\)/g;
    let m;
    while ((m = imgRe.exec(content)) !== null) {
      const rel = (m[1] || m[3] || "").replace(/^(\.\.\/)+/, "");
      const fname = (m[2] || m[4] || "").trim();
      if (!fname || seen.has(fname)) continue;
      seen.add(fname);
      const vaultPath = ctx.projPrefix ? `${ctx.projPrefix}/${rel}` : rel;
      const f = this.app.vault.getAbstractFileByPath(vaultPath) ||
        (ctx.projPrefix ? this.app.vault.getAbstractFileByPath(`${ctx.projPrefix}/media/user_uploaded/${fname}`) : null) ||
        (ctx.projPrefix ? this.app.vault.getAbstractFileByPath(`${ctx.projPrefix}/media/${fname}`) : null);
      items.push({ label: fname.replace(/\.[^.]+$/, "").replace(/_/g, " "), file: f instanceof TFile ? f : null });
    }
    return items;
  }

  _renderSection(root, key, title, items, mapItem, extraAction = null) {
    const sec = root.createDiv({ cls: "si-section" });
    const hdr = sec.createDiv({ cls: "si-section-hdr" });
    hdr.createSpan({ cls: "si-section-title", text: title });

    const right = hdr.createDiv({ cls: "si-section-right" });
    if (extraAction) {
      const btn = right.createEl("button", {
        cls: "si-board-btn",
        text: extraAction.label,
      });
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        extraAction.onClick();
      });
    }
    right.createSpan({ text: String(items.length) });
    right.createSpan({ text: this.collapsed[key] ? "›" : "⌄" });

    hdr.addEventListener("click", () => {
      this.collapsed[key] = !this.collapsed[key];
      this.refresh();
    });

    if (this.collapsed[key]) return;

    const list = sec.createDiv({ cls: "si-list" });
    if (items.length === 0) {
      list.createDiv({ cls: "si-empty", text: "Kayıt yok" });
      return;
    }

    const limit = this.showAll[key] ? items.length : 6;
    const visible = items.slice(0, limit);
    for (const raw of visible) {
      const mapped = mapItem(raw);
      const row = list.createDiv({
        cls: "si-item",
        attr: { title: mapped.sub ? `${mapped.label} (${mapped.sub})` : mapped.label },
      });
      row.createSpan({ cls: `si-icon ${mapped.iconCls}`, text: mapped.icon });
      row.createSpan({ cls: "si-item-label", text: mapped.label });
      if (mapped.sub) {
        row.createSpan({ cls: "si-item-sub", text: mapped.sub });
      }
      if (mapped.hoverPath) {
        row.addEventListener("mouseenter", (event) => {
          this.app.workspace.trigger("hover-link", {
            event,
            source: HOVER_SOURCE_ID,
            hoverParent: this,
            targetEl: row,
            linktext: mapped.hoverPath,
          });
        });
      }
      row.addEventListener("click", mapped.onClick);
    }

    if (items.length > 6 && !this.showAll[key]) {
      const more = list.createDiv({
        cls: "si-more",
        text: `${items.length - 6} öğe daha göster`,
      });
      more.addEventListener("click", () => {
        this.showAll[key] = true;
        this.refresh();
      });
    }
  }

  _setChatZoom(next, labelEl = null) {
    this.chatZoom = Math.max(60, Math.min(180, next));
    try {
      window.localStorage?.setItem("si-chat-zoom", String(this.chatZoom));
    } catch {}
    if (labelEl) labelEl.setText(`${this.chatZoom}%`);
    this._applyChatZoom();
  }

  _applyChatZoom() {
    const val = this.chatZoom === 100 ? "" : `${this.chatZoom}%`;
    this.app.workspace.iterateAllLeaves((leaf) => {
      if (leaf.view?.getViewType?.() !== "markdown") return;
      const vc = leaf.view?.containerEl;
      if (!vc) return;
      for (const el of vc.querySelectorAll(".markdown-preview-view, .cm-scroller")) {
        el.style.zoom = val;
      }
    });
  }

  async _openFile(file) {
    if (!(file instanceof TFile)) return;
    let targetLeaf = null;
    const recentRoot = this.app.workspace.getMostRecentLeaf(this.app.workspace.rootSplit);
    if (recentRoot && !recentRoot.getViewState().pinned && recentRoot.view?.getViewType?.() === "markdown") {
      targetLeaf = recentRoot;
    } else {
      const mdLeaves = this.app.workspace.getLeavesOfType("markdown");
      targetLeaf = mdLeaves.find((l) => !l.getViewState().pinned) || this.app.workspace.getLeaf(false);
    }
    await targetLeaf.openFile(file, { active: true });
    this.app.workspace.setActiveLeaf(targetLeaf, { focus: true });
  }

  _enhanceVideoViews() {
    const fmtTime = (sec) => {
      if (!isFinite(sec) || sec < 0) return "00:00";
      const s = Math.floor(sec);
      const m = Math.floor(s / 60);
      const r = s % 60;
      return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
    };

    this.app.workspace.iterateAllLeaves((leaf) => {
      const vc = leaf.view?.containerEl?.querySelector(".view-content");
      if (!vc) return;
      const video = vc.querySelector("video");
      if (!video || video.dataset.siEnhanced === "1") return;
      // Sadece doğrudan medya görüntüleyici yapraklarındaki videoları sarmala
      if (leaf.view?.getViewType?.() === "markdown") return;

      video.dataset.siEnhanced = "1";
      video.controls = false;
      video.playsInline = true;

      const wrap = document.createElement("div");
      wrap.className = "si-video-player";

      const stage = document.createElement("div");
      stage.className = "si-video-stage";

      const parent = video.parentElement;
      if (parent) {
        parent.insertBefore(wrap, video);
        stage.appendChild(video);
        wrap.appendChild(stage);
      } else {
        return;
      }

      const bar = document.createElement("div");
      bar.className = "si-video-bar";

      const playBtn = document.createElement("button");
      playBtn.className = "si-vbtn si-vbtn-primary";
      playBtn.textContent = video.paused ? "▶" : "⏸";
      playBtn.title = "Oynat / Duraklat";

      const backBtn = document.createElement("button");
      backBtn.className = "si-vbtn";
      backBtn.textContent = "-5s";
      backBtn.title = "5 saniye geri";

      const fwdBtn = document.createElement("button");
      fwdBtn.className = "si-vbtn";
      fwdBtn.textContent = "+5s";
      fwdBtn.title = "5 saniye ileri";

      const seek = document.createElement("input");
      seek.type = "range";
      seek.className = "si-vseek";
      seek.min = "0";
      seek.max = "1000";
      seek.value = "0";

      const timeLbl = document.createElement("span");
      timeLbl.className = "si-vtime";
      timeLbl.textContent = "00:00 / 00:00";

      const speeds = [0.5, 1, 1.25, 1.5, 2];
      let spIdx = 1;
      const speedBtn = document.createElement("button");
      speedBtn.className = "si-vbtn";
      speedBtn.textContent = "1x";
      speedBtn.title = "Oynatma hızı";

      const loopBtn = document.createElement("button");
      loopBtn.className = "si-vbtn";
      loopBtn.textContent = "🔁";
      loopBtn.title = "Döngü";

      const muteBtn = document.createElement("button");
      muteBtn.className = "si-vbtn";
      muteBtn.textContent = video.muted ? "🔇" : "🔊";
      muteBtn.title = "Sesi aç / kapat";

      const fsBtn = document.createElement("button");
      fsBtn.className = "si-vbtn";
      fsBtn.textContent = "⛶";
      fsBtn.title = "Tam ekran";

      bar.append(playBtn, backBtn, fwdBtn, seek, timeLbl, speedBtn, loopBtn, muteBtn, fsBtn);
      wrap.appendChild(bar);

      const togglePlay = () => {
        if (video.paused) video.play().catch(() => {});
        else video.pause();
      };

      stage.addEventListener("click", togglePlay);
      playBtn.addEventListener("click", togglePlay);
      backBtn.addEventListener("click", () => {
        video.currentTime = Math.max(0, (video.currentTime || 0) - 5);
      });
      fwdBtn.addEventListener("click", () => {
        const dur = isFinite(video.duration) ? video.duration : Infinity;
        video.currentTime = Math.min(dur, (video.currentTime || 0) + 5);
      });
      speedBtn.addEventListener("click", () => {
        spIdx = (spIdx + 1) % speeds.length;
        video.playbackRate = speeds[spIdx];
        speedBtn.textContent = `${speeds[spIdx]}x`;
      });
      loopBtn.addEventListener("click", () => {
        video.loop = !video.loop;
        loopBtn.classList.toggle("is-active", video.loop);
      });
      muteBtn.addEventListener("click", () => {
        video.muted = !video.muted;
        muteBtn.textContent = video.muted ? "🔇" : "🔊";
      });
      fsBtn.addEventListener("click", () => {
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        else wrap.requestFullscreen?.().catch(() => {});
      });
      seek.addEventListener("input", () => {
        if (isFinite(video.duration) && video.duration > 0) {
          video.currentTime = (Number(seek.value) / 1000) * video.duration;
        }
      });

      const syncUi = () => {
        playBtn.textContent = video.paused ? "▶" : "⏸";
        const cur = video.currentTime || 0;
        const dur = isFinite(video.duration) ? video.duration : 0;
        timeLbl.textContent = `${fmtTime(cur)} / ${fmtTime(dur)}`;
        if (dur > 0) seek.value = String(Math.round((cur / dur) * 1000));
      };
      video.addEventListener("play", syncUi);
      video.addEventListener("pause", syncUi);
      video.addEventListener("timeupdate", syncUi);
      video.addEventListener("loadedmetadata", syncUi);
      syncUi();
    });
  }
};
