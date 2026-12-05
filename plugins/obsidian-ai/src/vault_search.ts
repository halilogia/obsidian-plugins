import { App, TFile } from "obsidian";
import { t } from "./i18n";

/**
 * Obsidian AI - Grounded Vault Search Engine
 * Hizli, yerel ve sifir dis bagimlilikli kisisel not kasasi arama motoru.
 */

export async function searchVault(
  app: App,
  query: string,
  maxFiles: number = 4,
  maxCharsPerFile: number = 1200
): Promise<string> {
  try {
    if (!app || !app.vault || !query || !query.trim()) return "";
    const files: TFile[] = app.vault.getMarkdownFiles();
    if (!files || files.length === 0) return "";

    const stopwords = new Set([
      "ve", "ile", "bir", "bu", "şu", "o", "da", "de", "için", "gibi", "kadar", "daha", "en", "çok",
      "her", "şey", "mi", "mı", "mu", "mü", "nasıl", "nedir", "neden", "kim", "hangi",
      "the", "a", "an", "and", "or", "of", "to", "in", "for", "on", "with", "at", "by", "from", "is", "it"
    ]);

    const tokens = query
      .toLowerCase()
      .replace(/[^a-zA-Z0-9ğüşıöçĞÜŞİÖÇ\s]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length > 2 && !stopwords.has(t));

    if (tokens.length === 0) return "";

    interface ScoredFile {
      file: TFile;
      score: number;
    }

    const scores: ScoredFile[] = [];

    for (const file of files) {
      let score = 0;
      const lowerName = file.basename.toLowerCase();
      const lowerPath = file.path.toLowerCase();

      // 1. Dosya adi ve yol puani
      for (const token of tokens) {
        if (lowerName.includes(token)) score += 18;
        else if (lowerPath.includes(token)) score += 8;
      }

      // 2. Metadata, Etiket ve Baslik puani
      const cache = app.metadataCache.getFileCache(file);
      if (cache) {
        if (cache.tags) {
          for (const tag of cache.tags) {
            const lowerTag = tag.tag.toLowerCase();
            for (const token of tokens) {
              if (lowerTag.includes(token)) score += 12;
            }
          }
        }
        if (cache.headings) {
          for (const h of cache.headings) {
            const lowerHeading = h.heading.toLowerCase();
            for (const token of tokens) {
              if (lowerHeading.includes(token)) score += 10;
            }
          }
        }
      }

      // Sadece on filtreyi gecen adaylarin govdesini oku (Hiz icin optimize edilmistir)
      if (score > 0) {
        scores.push({ file, score });
      }
    }

    if (scores.length === 0) {
      // Eger isim ve basliklarda hic eslesme yoksa ilk 25 dosyada icerik taramasi yap
      for (const file of files.slice(0, 25)) {
        try {
          const content = await app.vault.cachedRead(file);
          const lowerContent = content.toLowerCase();
          let hitCount = 0;
          for (const token of tokens) {
            if (lowerContent.includes(token)) hitCount += 4;
          }
          if (hitCount > 0) {
            scores.push({ file, score: hitCount });
          }
        } catch (e) {
          // dosya okuma atlandi
        }
      }
    } else {
      // Ilk eslesenlerin icerik derinligini de puana ekle
      const topCandidates = scores.sort((a, b) => b.score - a.score).slice(0, maxFiles * 2);
      for (const candidate of topCandidates) {
        try {
          const content = await app.vault.cachedRead(candidate.file);
          const lowerContent = content.toLowerCase();
          for (const token of tokens) {
            if (lowerContent.includes(token)) candidate.score += 5;
          }
        } catch (e) {
          // cache okuma hatasi
        }
      }
    }

    if (scores.length === 0) return "";

    scores.sort((a, b) => b.score - a.score);
    const selectedFiles = scores.slice(0, maxFiles);

    const contextBlocks: string[] = [];

    for (const item of selectedFiles) {
      try {
        const fullContent = await app.vault.cachedRead(item.file);
        // YAML frontmatter blogunu temizle
        const cleanContent = fullContent.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "").trim();
        const snippet = cleanContent.length > maxCharsPerFile
          ? cleanContent.slice(0, maxCharsPerFile) + "\n" + t("prompt.vault.continued")
          : cleanContent;

        contextBlocks.push(`${t("prompt.vault.sourceHeader", { name: item.file.basename, path: item.file.path })}\n${snippet}\n`);
      } catch (err) {
        console.warn(`[Obsidian AI] Not okunamadi: ${item.file.path}`);
      }
    }

    return contextBlocks.join("\n\n");
  } catch (globalErr: any) {
    console.error("[Obsidian AI] Vault Arama Hatasi:", globalErr);
    return "";
  }
}
