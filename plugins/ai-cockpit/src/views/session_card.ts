import { SVG_BOOK_OPEN, SVG_PEN } from "../constants";
import { agentClass } from "../parsers";
import { t } from "../i18n";
import type { Highlight, Session, SubagentGroup } from "../types";

export interface SessionCardOptions {
  session: Session;
  showProject: boolean;
  highlights: Highlight[];
  subagents?: SubagentGroup;
  onOpenNote: (...paths: string[]) => void;
  onOpenNoteAtLine: (filePath: string, lineNumber: number, targetText: string) => void;
  onLearn: (session: Session, highlights: Highlight[]) => void;
}

export function renderSessionCard(parent: HTMLElement, opts: SessionCardOptions): void {
  const { session: s, showProject, highlights: hls, subagents, onOpenNote, onOpenNoteAtLine, onLearn } = opts;
  const c = parent.createDiv(`aic-card aic-${agentClass(s.agent)}`);
  const meta = c.createDiv("aic-card-meta");
  meta.createSpan({ cls: "aic-dot" });
  meta.createSpan({
    cls: "aic-card-sub",
    text: showProject ? `${s.project} · ${s.agent}` : `${s.date} · ${s.agent}`
  });

  c.createDiv({ cls: "aic-card-title", text: s.title });

  if (hls.length > 0) {
    const hlBox = c.createDiv("aic-card-highlights");
    hlBox.style.cursor = "pointer";
    hlBox.setAttribute("title", t("cockpit.highlight.jump"));

    const badge = hlBox.createDiv("aic-hl-badge");
    badge.innerHTML = `${SVG_PEN}<span>${t("cockpit.highlight.count", { n: hls.length })}</span>`;

    // İlk fosforlu alıntıyı göster
    const snippet = hlBox.createDiv("aic-hl-snippet");
    snippet.setText(`“${hls[0].text}”`);

    // Tüm sarı kutucuğa tıklanırsa doğrudan ilk fosforlu kısma odaklan
    hlBox.addEventListener("click", (ev) => {
      ev.stopPropagation();
      onOpenNoteAtLine(`${s.rel_path}/${s.chat_file}`, hls[0].line, hls[0].text);
    });

    if (hls.length > 1) {
      const moreEl = hlBox.createDiv({ cls: "aic-hl-more", text: t("cockpit.highlight.more", { n: hls.length - 1 }) });
      moreEl.addEventListener("click", (ev) => {
        ev.stopPropagation();
        // İkinci fosforlu alıntıya git
        onOpenNoteAtLine(`${s.rel_path}/${s.chat_file}`, hls[1].line, hls[1].text);
      });
    }
  }

  const foot = c.createDiv("aic-card-foot");
  foot.createSpan({
    cls: "aic-card-msg",
    text: s.msg_count && s.msg_count > 0 ? t("cockpit.card.messages", { n: s.msg_count }) : t("cockpit.card.session")
  });

  const actions = foot.createDiv("aic-card-actions");

  if (subagents && subagents.items.length > 0) {
    const subBtn = actions.createEl("button", {
      cls: "aic-sub-btn",
      text: `Alt Ajanlar (${subagents.items.length})`,
      attr: { title: "Bu oturumda çalışan subagent kayıtlarını göster/gizle" }
    });
    const subList = c.createDiv("aic-sub-list");
    subList.style.display = "none";
    subList.addEventListener("click", (e: MouseEvent) => e.stopPropagation());

    for (const item of subagents.items) {
      const row = subList.createEl("button", {
        cls: "aic-sub-item",
        text: item.title
      });
      row.addEventListener("click", (e: MouseEvent) => {
        e.stopPropagation();
        onOpenNote(item.path);
      });
    }
    const readmeLink = subList.createEl("button", {
      cls: "aic-sub-readme",
      text: "Tümünü aç (README)"
    });
    readmeLink.addEventListener("click", (e: MouseEvent) => {
      e.stopPropagation();
      onOpenNote(subagents.readmePath);
    });

    subBtn.addEventListener("click", (e: MouseEvent) => {
      e.stopPropagation();
      const open = subList.style.display === "none";
      subList.style.display = open ? "flex" : "none";
      subBtn.toggleClass("is-open", open);
    });
  }

  const learnBtn = actions.createEl("button", {
    cls: "aic-learn-btn",
    attr: {
      title: t("cockpit.learn.title"),
      "aria-label": t("cockpit.learn.aria")
    }
  });
  learnBtn.innerHTML = `${SVG_BOOK_OPEN}<span>${t("cockpit.learn.label")}</span>`;
  learnBtn.addEventListener("click", (e: MouseEvent) => {
    e.stopPropagation();
    onLearn(s, hls);
  });

  c.addEventListener("click", () => {
    if (s.rel_path.toLowerCase().endsWith(".md")) {
      onOpenNote(s.rel_path);
    } else {
      onOpenNote(`${s.rel_path}/README.md`, `${s.rel_path}/${s.chat_file}`, s.rel_path);
    }
  });
}
