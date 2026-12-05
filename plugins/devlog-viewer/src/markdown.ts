// Frontmatter/YAML parsing and Markdown-to-HTML rendering
import { parseYaml } from "obsidian";
import { escapeHtml, sanitizeUrl } from "./format_utils";

export function parseFrontmatter(rawContent: string): { meta: any; body: string } {
  const lines = rawContent.split(/\r?\n/);
  if (lines.length < 3 || lines[0].trim() !== "---") {
    return { meta: null, body: rawContent };
  }
  let closingIdx = -1;
  for (let i = 1; i < lines.length; i++) {
    if (lines[i].trim() === "---") {
      closingIdx = i;
      break;
    }
  }
  if (closingIdx === -1) {
    return { meta: null, body: rawContent };
  }

  const yamlText = lines.slice(1, closingIdx).join("\n");
  const bodyText = lines.slice(closingIdx + 1).join("\n").trim();

  let meta: any = null;
  if (typeof parseYaml === "function") {
    try {
      meta = parseYaml(yamlText);
    } catch (e) {
      meta = null;
    }
  }

  if (!meta) {
    meta = fallbackYamlParse(yamlText);
  }

  return { meta, body: bodyText };
}

export function fallbackYamlParse(text: string): Record<string, any> {
  const obj: Record<string, any> = {};
  const lines = text.split(/\r?\n/);
  let currentKey: string | null = null;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    if (trimmed.startsWith("- ") && currentKey) {
      const val = trimmed.slice(2).trim().replace(/^['"]|['"]$/g, "");
      if (!Array.isArray(obj[currentKey])) obj[currentKey] = [];
      obj[currentKey].push(val);
      continue;
    }

    const colonIdx = trimmed.indexOf(":");
    if (colonIdx > 0) {
      const key = trimmed.slice(0, colonIdx).trim();
      const rawVal = trimmed.slice(colonIdx + 1).trim().replace(/^['"]|['"]$/g, "");
      currentKey = key;
      if (rawVal === "" || rawVal === "[]") {
        obj[key] = [];
      } else if (rawVal === "true") {
        obj[key] = true;
      } else if (rawVal === "false") {
        obj[key] = false;
      } else if (!isNaN(Number(rawVal)) && rawVal !== "") {
        obj[key] = Number(rawVal);
      } else {
        obj[key] = rawVal;
      }
    }
  }
  return obj;
}

export function renderInline(str: string): string {
  let res = escapeHtml(str);
  res = res.split(/(`[^`]+`|!?\[[^\]]*\]\([^)]+\))/g).map((part) => {
    if (part.startsWith("`") && part.endsWith("`")) {
      return `<code>${part.slice(1, -1)}</code>`;
    }
    const img = part.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (img) {
      const safeSrc = sanitizeUrl(img[2]);
      return safeSrc ? `<img src="${safeSrc}" alt="${img[1]}" loading="lazy">` : "";
    }
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) {
      const safeHref = sanitizeUrl(link[2]);
      return safeHref ? `<a href="${safeHref}" target="_blank" rel="noopener">${link[1]}</a>` : link[1];
    }
    return part;
  }).join("");

  res = res.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  res = res.replace(/==([^=]+)==/g, "<mark>$1</mark>");
  res = res.replace(/_([^_]+)_/g, "<em>$1</em>");
  res = res.replace(/~~([^~]+)~~/g, "<del>$1</del>");
  return res;
}

export function markdownToHtml(md: string): string {
  if (!md) return "";
  const lines = md.split(/\r?\n/);
  const out: string[] = [];
  let inCodeBlock = false;
  let codeBlockLang = "";
  let inList = false;
  let inReferences = false;
  let inDetails = false;

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];

    if (rawLine.trim().startsWith("```")) {
      if (inReferences) { out.push("</ol></div>"); inReferences = false; }
      if (!inCodeBlock) {
        if (inList) { out.push("</ul>"); inList = false; }
        inCodeBlock = true;
        codeBlockLang = rawLine.trim().slice(3).trim();
        out.push(`<pre><code class="lang-${escapeHtml(codeBlockLang)}">`);
      } else {
        inCodeBlock = false;
        out.push("</code></pre>");
      }
      continue;
    }

    if (inCodeBlock) {
      out.push(escapeHtml(rawLine));
      continue;
    }

    const trimmed = rawLine.trim();

    const disclosure = trimmed.match(/^<details>\s*(?:<summary>(.*?)<\/summary>)?$/);
    const summary = trimmed.match(/^<summary>(.*?)<\/summary>$/);
    if (disclosure || (summary && inDetails) || (trimmed === "</details>" && inDetails)) {
      if (inList) { out.push("</ul>"); inList = false; }
      if (inReferences) { out.push("</ol></div>"); inReferences = false; }
      if (disclosure && !inDetails) {
        out.push("<details>");
        inDetails = true;
        if (disclosure[1]) out.push(`<summary>${escapeHtml(disclosure[1])}</summary>`);
      } else if (summary) {
        out.push(`<summary>${escapeHtml(summary[1])}</summary>`);
      } else if (trimmed === "</details>") {
        out.push("</details>");
        inDetails = false;
      }
      continue;
    }

    const reference = trimmed.match(/^\[\^(\d+)\]:\s*(.+)$/);
    if (reference) {
      if (inList) { out.push("</ul>"); inList = false; }
      if (!inReferences) { out.push('<div class="references-section"><ol>'); inReferences = true; }
      out.push(`<li id="ref-${reference[1]}" value="${reference[1]}">${renderInline(reference[2])}</li>`);
      continue;
    }
    if (trimmed && inReferences) {
      out.push("</ol></div>");
      inReferences = false;
    }

    if (!trimmed) {
      if (inList) { out.push("</ul>"); inList = false; }
      continue;
    }

    const h3Match = trimmed.match(/^###\s+(.+)$/);
    if (h3Match) {
      if (inList) { out.push("</ul>"); inList = false; }
      out.push(`<h3>${renderInline(h3Match[1])}</h3>`);
      continue;
    }
    const h2Match = trimmed.match(/^##\s+(.+)$/);
    if (h2Match) {
      if (inList) { out.push("</ul>"); inList = false; }
      out.push(`<h2>${renderInline(h2Match[1])}</h2>`);
      continue;
    }
    const h1Match = trimmed.match(/^#\s+(.+)$/);
    if (h1Match) {
      if (inList) { out.push("</ul>"); inList = false; }
      out.push(`<h1>${renderInline(h1Match[1])}</h1>`);
      continue;
    }

    const listMatch = trimmed.match(/^[-*]\s+(.+)$/);
    if (listMatch) {
      if (!inList) { out.push("<ul>"); inList = true; }
      out.push(`<li>${renderInline(listMatch[1])}</li>`);
      continue;
    }

    if (inList) { out.push("</ul>"); inList = false; }
    out.push(`<p>${renderInline(trimmed)}</p>`);
  }

  if (inList) out.push("</ul>");
  if (inCodeBlock) out.push("</code></pre>");
  if (inReferences) out.push("</ol></div>");
  if (inDetails) out.push("</details>");

  return out.join("\n");
}
