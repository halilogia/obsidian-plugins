// DevLog Card Renderer Component
import { DevLogEntry, DevLogMeta, GitInfo } from "./types";
import { t } from "./i18n";
import { CARD_ICONS } from "./icons";
import { escapeHtml, formatNumber, sanitizeUrl } from "./format_utils";
import { renderInline } from "./markdown";

export { CARD_ICONS };

export interface CardCallbacks {
  onOpenNote: (filePath: string) => void;
  onOpenImage: (url: string, caption?: string) => void;
  onTagClick: (tag: string) => void;
}

const VERIFICATION_STYLES: Record<string, { cls: string; key: string }> = {
  verified: { cls: "badge-verified", key: "card.verified" },
  partial: { cls: "badge-partial", key: "card.partial" },
  failed: { cls: "badge-failed", key: "card.failed" }
};

function buildVerificationBadge(rawVerification: DevLogMeta["verification"]): HTMLElement {
  const vStatus = typeof rawVerification === "object" && rawVerification !== null
    ? ((rawVerification as any).status || "unverified")
    : String(rawVerification);

  const style = VERIFICATION_STYLES[vStatus] ?? { cls: "badge-unverified", key: "card.unverified" };
  const vBadge = document.createElement("span");
  vBadge.className = `badge-verification ${style.cls}`;
  vBadge.textContent = t(style.key);
  return vBadge;
}

function buildCardMetaBar(entry: DevLogEntry, callbacks: CardCallbacks): HTMLElement {
  const m = entry.meta;
  const metaBar = document.createElement("div");
  metaBar.className = "card-meta-bar";

  const leftMeta = document.createElement("div");
  leftMeta.className = "card-meta-left";
  const dayNumber = m.dayNumber || 1;
  const entryNumber = m.entryNumber || 1;
  leftMeta.innerHTML = `
    <span class="badge-day">${escapeHtml(t("card.day", { day: dayNumber }))}</span>
    <span class="badge-entry">#${entryNumber}</span>
    <span class="card-date">&bull;&nbsp; ${escapeHtml(m.occurredOn)}</span>
  `;
  metaBar.appendChild(leftMeta);

  const rightBadges = document.createElement("div");
  rightBadges.className = "card-meta-badges";

  if (m.isLearn) {
    const learnBadge = document.createElement("span");
    learnBadge.className = "badge-learn";
    learnBadge.innerHTML = `<span>🧠</span> ${escapeHtml(t("card.learned"))}`;
    learnBadge.title = t("card.learnedTitle");
    rightBadges.appendChild(learnBadge);
  }

  if (m.verification) {
    rightBadges.appendChild(buildVerificationBadge(m.verification));
  }

  const projTag = document.createElement("span");
  projTag.className = "card-project-tag";
  projTag.textContent = m.project;
  rightBadges.appendChild(projTag);

  const openNoteBtn = document.createElement("button");
  openNoteBtn.className = "btn-open-note";
  openNoteBtn.type = "button";
  openNoteBtn.innerHTML = `${CARD_ICONS.external} <span>${escapeHtml(t("card.openNote"))}</span>`;
  openNoteBtn.title = t("card.openNoteTitle");
  openNoteBtn.addEventListener("click", () => callbacks.onOpenNote(entry.filePath));
  rightBadges.appendChild(openNoteBtn);

  metaBar.appendChild(rightBadges);
  return metaBar;
}

function buildCardStatsRow(m: DevLogMeta, g: GitInfo): HTMLElement | null {
  const tel = m.telemetry || {};
  const stats: string[] = [];
  if (tel.prompts !== undefined) stats.push(`<strong>${tel.prompts}</strong> ${escapeHtml(t("card.stats.messages"))}`);
  if (tel.tokensBurned) stats.push(`<strong>${formatNumber(tel.tokensBurned)}</strong> ${escapeHtml(t("card.stats.tokens"))}`);
  if (tel.cost) stats.push(`<strong>${tel.cost}</strong>`);
  if (tel.duration) stats.push(`<strong>${tel.duration}</strong>`);
  if (g.commits && g.commits.length > 0) stats.push(`<strong>${g.commits.length}</strong> ${escapeHtml(t("card.stats.commits"))}`);
  if (g.files && g.files.length > 0) stats.push(`<strong>${g.files.length}</strong> ${escapeHtml(t("card.stats.files"))}`);

  if (stats.length === 0) return null;

  const statsRow = document.createElement("div");
  statsRow.className = "card-stats-row";
  statsRow.innerHTML = stats.join(' <span class="stat-sep">&bull;</span> ');
  return statsRow;
}

function buildCardBodyDetails(htmlContent: string): HTMLElement {
  const bodyDetails = document.createElement("details");
  bodyDetails.className = "card-body-details";
  bodyDetails.innerHTML = `
    <summary class="body-summary-trigger">
      <span class="trigger-label">${escapeHtml(t("card.details"))}</span>
      <span class="trigger-icon">&#9662;</span>
    </summary>
    <div class="card-body-content markdown-rendered">
      ${htmlContent}
    </div>
  `;
  return bodyDetails;
}

function buildCardMediaGallery(media: DevLogMeta["media"], onOpenImage: CardCallbacks["onOpenImage"]): HTMLElement {
  const mediaSection = document.createElement("div");
  mediaSection.className = "card-media-gallery";
  mediaSection.innerHTML = `<span class="media-gallery-title">${escapeHtml(t("card.media.title"))}</span>`;

  const grid = document.createElement("div");
  grid.className = "media-grid";

  media.forEach((item) => {
    const thumb = document.createElement("div");
    thumb.className = "media-thumb";
    thumb.innerHTML = `
      <img src="${escapeHtml(sanitizeUrl(item.url))}" alt="${escapeHtml(item.caption || t("card.media.alt"))}" loading="lazy">
      ${item.caption ? `<span class="thumb-caption">${escapeHtml(item.caption)}</span>` : ""}
    `;
    thumb.addEventListener("click", () => onOpenImage(item.url, item.caption));
    grid.appendChild(thumb);
  });

  mediaSection.appendChild(grid);
  return mediaSection;
}

function buildCardGitSection(g: GitInfo): HTMLElement | null {
  const added = g.added || 0;
  const deleted = g.deleted || 0;
  const totalLines = added + deleted;

  if (totalLines === 0 && (!g.files || g.files.length === 0)) return null;

  const gitSection = document.createElement("div");
  gitSection.className = "card-git-section";

  let diffBarHtml = "";
  if (totalLines > 0) {
    const addPct = Math.round((added / totalLines) * 100);
    const delPct = 100 - addPct;
    diffBarHtml = `
      <div class="diff-bar" title="${escapeHtml(t("card.diffTitle", { added, deleted }))}">
        <span class="diff-add-bar" style="width: ${addPct}%;"></span>
        <span class="diff-del-bar" style="width: ${delPct}%;"></span>
      </div>
    `;
  }

  gitSection.innerHTML = `
    <div class="git-header">
      <span class="git-title">${escapeHtml(t("card.git.title"))}</span>
      <span class="git-stats">
        <span class="stat-add">+${formatNumber(added)}</span>
        <span class="stat-del">-${formatNumber(deleted)}</span>
      </span>
    </div>
    ${diffBarHtml}
  `;

  if (g.files && g.files.length > 0) {
    const fileListDetails = document.createElement("details");
    fileListDetails.className = "git-files-details";
    fileListDetails.innerHTML = `
      <summary class="git-files-trigger">
        <span>${escapeHtml(t("card.git.files", { count: g.files.length }))}</span>
        <span class="trigger-icon">&#9662;</span>
      </summary>
      <ul class="git-files-list">
        ${g.files.map((f) => `
          <li class="git-file-item">
            <span class="file-path" title="${escapeHtml(f.path)}">${escapeHtml(f.path)}</span>
            <span class="file-diff">
              ${f.added !== undefined ? `<span class="stat-add">+${f.added}</span>` : ""}
              ${f.deleted !== undefined ? `<span class="stat-del">-${f.deleted}</span>` : ""}
            </span>
          </li>
        `).join("")}
      </ul>
    `;
    gitSection.appendChild(fileListDetails);
  }

  return gitSection;
}

function buildCardReferences(references: DevLogMeta["references"]): HTMLElement {
  const refBox = document.createElement("div");
  refBox.className = "card-references";
  refBox.innerHTML = `
    <span class="ref-label">${escapeHtml(t("card.references"))}</span>
    <div class="ref-pills">
      ${references.map((r) => `
        <a href="${escapeHtml(sanitizeUrl(r.url))}" class="ref-pill" target="_blank" rel="noopener">
          ${CARD_ICONS.link} <span>${escapeHtml(r.title || r.url)}</span>
        </a>
      `).join("")}
    </div>
  `;
  return refBox;
}

function buildCardTagsRow(tags: string[], onTagClick: CardCallbacks["onTagClick"]): HTMLElement {
  const tagRow = document.createElement("div");
  tagRow.className = "card-tags-row";
  tags.forEach((tag) => {
    const tPill = document.createElement("span");
    tPill.className = "tag-label";
    tPill.textContent = `#${tag}`;
    tPill.addEventListener("click", () => onTagClick(tag));
    tagRow.appendChild(tPill);
  });
  return tagRow;
}

export function createCardElement(entry: DevLogEntry, callbacks: CardCallbacks): HTMLElement {
  const m = entry.meta;
  const g = m.git || { added: 0, deleted: 0, commits: [], files: [] };

  const card = document.createElement("article");
  card.className = "devlog-card" + (m.isLearn ? " devlog-card-learning" : "");
  card.id = m.id;

  card.appendChild(buildCardMetaBar(entry, callbacks));

  const headline = document.createElement("h2");
  headline.className = "card-headline";
  headline.textContent = m.headline;
  card.appendChild(headline);

  const statsRow = buildCardStatsRow(m, g);
  if (statsRow) card.appendChild(statsRow);

  if (m.summary) {
    const summaryBox = document.createElement("div");
    summaryBox.className = "card-summary";
    summaryBox.innerHTML = renderInline(m.summary);
    card.appendChild(summaryBox);
  }

  if (entry.htmlContent && entry.htmlContent.trim()) {
    card.appendChild(buildCardBodyDetails(entry.htmlContent));
  }

  if (m.media && m.media.length > 0) {
    card.appendChild(buildCardMediaGallery(m.media, callbacks.onOpenImage));
  }

  const gitSection = buildCardGitSection(g);
  if (gitSection) card.appendChild(gitSection);

  if (m.references && m.references.length > 0) {
    card.appendChild(buildCardReferences(m.references));
  }

  if (m.tags && m.tags.length > 0) {
    card.appendChild(buildCardTagsRow(m.tags, callbacks.onTagClick));
  }

  return card;
}
