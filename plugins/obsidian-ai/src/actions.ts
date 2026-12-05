import type { ActionItem } from "./types";
import { SVG_ICONS } from "./icons";
import { t } from "./i18n";

/** Return the localized list of built-in AI actions. */
export function getActions(): ActionItem[] {
  return [
    // --- Notion AI Imza Ozellikleri: Workspace & Yapisal Icerik ---
    {
      id: "vault_qa",
      title: t("action.vault_qa.title"),
      desc: t("action.vault_qa.desc"),
      icon: SVG_ICONS.vault,
      isVaultContext: true,
      systemPrompt: t("prompt.vault_qa.system")
    },
    {
      id: "create_table",
      title: t("action.create_table.title"),
      desc: t("action.create_table.desc"),
      icon: SVG_ICONS.table,
      systemPrompt: t("prompt.create_table.system")
    },
    {
      id: "autofill_properties",
      title: t("action.autofill_properties.title"),
      desc: t("action.autofill_properties.desc"),
      icon: SVG_ICONS.tags,
      isFrontmatter: true,
      systemPrompt: t("prompt.autofill_properties.system")
    },
    {
      id: "key_takeaways",
      title: t("action.key_takeaways.title"),
      desc: t("action.key_takeaways.desc"),
      icon: SVG_ICONS.summarize,
      systemPrompt: t("prompt.key_takeaways.system")
    },
    {
      id: "pros_and_cons",
      title: t("action.pros_and_cons.title"),
      desc: t("action.pros_and_cons.desc"),
      icon: SVG_ICONS.scale,
      systemPrompt: t("prompt.pros_and_cons.system")
    },
    {
      id: "code_assistant",
      title: t("action.code_assistant.title"),
      desc: t("action.code_assistant.desc"),
      icon: SVG_ICONS.code,
      systemPrompt: t("prompt.code_assistant.system")
    },
    {
      id: "social_repurpose",
      title: t("action.social_repurpose.title"),
      desc: t("action.social_repurpose.desc"),
      icon: SVG_ICONS.share,
      systemPrompt: t("prompt.social_repurpose.system")
    },
    {
      id: "extract_glossary",
      title: t("action.extract_glossary.title"),
      desc: t("action.extract_glossary.desc"),
      icon: SVG_ICONS.book,
      systemPrompt: t("prompt.extract_glossary.system")
    },

    // --- Belge Baglami ve Uretim ---
    {
      id: "document_qa",
      title: t("action.document_qa.title"),
      desc: t("action.document_qa.desc"),
      icon: SVG_ICONS.documentText,
      isDocumentContext: true,
      systemPrompt: t("prompt.document_qa.system")
    },
    {
      id: "brainstorm",
      title: t("action.brainstorm.title"),
      desc: t("action.brainstorm.desc"),
      icon: SVG_ICONS.lightbulb,
      systemPrompt: t("prompt.brainstorm.system")
    },
    {
      id: "draft_article",
      title: t("action.draft_article.title"),
      desc: t("action.draft_article.desc"),
      icon: SVG_ICONS.fileText,
      systemPrompt: t("prompt.draft_article.system")
    },
    {
      id: "explain_simply",
      title: t("action.explain_simply.title"),
      desc: t("action.explain_simply.desc"),
      icon: SVG_ICONS.search,
      systemPrompt: t("prompt.explain_simply.system")
    },

    // --- 5 Ayri Ton Secenegi (Notion AI Ton Matrisi) ---
    {
      id: "tone_professional",
      title: t("action.tone_professional.title"),
      desc: t("action.tone_professional.desc"),
      icon: SVG_ICONS.briefcase,
      systemPrompt: t("prompt.tone_professional.system")
    },
    {
      id: "tone_casual",
      title: t("action.tone_casual.title"),
      desc: t("action.tone_casual.desc"),
      icon: SVG_ICONS.coffee,
      systemPrompt: t("prompt.tone_casual.system")
    },
    {
      id: "tone_straightforward",
      title: t("action.tone_straightforward.title"),
      desc: t("action.tone_straightforward.desc"),
      icon: SVG_ICONS.target,
      systemPrompt: t("prompt.tone_straightforward.system")
    },
    {
      id: "tone_confident",
      title: t("action.tone_confident.title"),
      desc: t("action.tone_confident.desc"),
      icon: SVG_ICONS.zap,
      systemPrompt: t("prompt.tone_confident.system")
    },
    {
      id: "tone_friendly",
      title: t("action.tone_friendly.title"),
      desc: t("action.tone_friendly.desc"),
      icon: SVG_ICONS.smile,
      systemPrompt: t("prompt.tone_friendly.system")
    },

    // --- Coklu Dil Ceviri Menusu (7 Dil) ---
    {
      id: "translate_en",
      title: t("action.translate_en.title"),
      desc: t("action.translate_en.desc"),
      icon: SVG_ICONS.languages,
      systemPrompt: t("prompt.translate_en.system")
    },
    {
      id: "translate_tr",
      title: t("action.translate_tr.title"),
      desc: t("action.translate_tr.desc"),
      icon: SVG_ICONS.languages,
      systemPrompt: t("prompt.translate_tr.system")
    },
    {
      id: "translate_de",
      title: t("action.translate_de.title"),
      desc: t("action.translate_de.desc"),
      icon: SVG_ICONS.languages,
      systemPrompt: t("prompt.translate_de.system")
    },
    {
      id: "translate_es",
      title: t("action.translate_es.title"),
      desc: t("action.translate_es.desc"),
      icon: SVG_ICONS.languages,
      systemPrompt: t("prompt.translate_es.system")
    },
    {
      id: "translate_fr",
      title: t("action.translate_fr.title"),
      desc: t("action.translate_fr.desc"),
      icon: SVG_ICONS.languages,
      systemPrompt: t("prompt.translate_fr.system")
    },
    {
      id: "translate_ja",
      title: t("action.translate_ja.title"),
      desc: t("action.translate_ja.desc"),
      icon: SVG_ICONS.languages,
      systemPrompt: t("prompt.translate_ja.system")
    },
    {
      id: "translate_ru",
      title: t("action.translate_ru.title"),
      desc: t("action.translate_ru.desc"),
      icon: SVG_ICONS.languages,
      systemPrompt: t("prompt.translate_ru.system")
    },

    // --- Temel Duzenleme ve Yapilandirma ---
    {
      id: "meeting_notes",
      title: t("action.meeting_notes.title"),
      desc: t("action.meeting_notes.desc"),
      icon: SVG_ICONS.clipboard,
      systemPrompt: t("prompt.meeting_notes.system")
    },
    {
      id: "action_items",
      title: t("action.action_items.title"),
      desc: t("action.action_items.desc"),
      icon: SVG_ICONS.listTodo,
      systemPrompt: t("prompt.action_items.system")
    },
    {
      id: "improve",
      title: t("action.improve.title"),
      desc: t("action.improve.desc"),
      icon: SVG_ICONS.sparkle,
      systemPrompt: t("prompt.improve.system")
    },
    {
      id: "continue",
      title: t("action.continue.title"),
      desc: t("action.continue.desc"),
      icon: SVG_ICONS.pen,
      systemPrompt: t("prompt.continue.system")
    },
    {
      id: "summarize",
      title: t("action.summarize.title"),
      desc: t("action.summarize.desc"),
      icon: SVG_ICONS.summarize,
      systemPrompt: t("prompt.summarize.system")
    },
    {
      id: "fix_grammar",
      title: t("action.fix_grammar.title"),
      desc: t("action.fix_grammar.desc"),
      icon: SVG_ICONS.check,
      systemPrompt: t("prompt.fix_grammar.system")
    },
    {
      id: "make_shorter",
      title: t("action.make_shorter.title"),
      desc: t("action.make_shorter.desc"),
      icon: SVG_ICONS.minimize,
      systemPrompt: t("prompt.make_shorter.system")
    },
    {
      id: "make_longer",
      title: t("action.make_longer.title"),
      desc: t("action.make_longer.desc"),
      icon: SVG_ICONS.maximize,
      systemPrompt: t("prompt.make_longer.system")
    }
  ];
}
