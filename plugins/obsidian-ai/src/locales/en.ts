export const EN: Record<string, string> = {
  // --- Commands / Shell ---
  "command.inline.name": "Obsidian AI: Open Inline Assistant",
  "command.quote.name": "Obsidian AI: Quote Selected Text (Quote Ctrl+L)",
  "status.title": "Obsidian AI (Ctrl+J)",
  "status.aria": "Open Obsidian AI Assistant",
  "pill.aria": "Obsidian AI Shortcuts",
  "pill.highlight.title": "Highlight with Highlighter Pen (Ctrl+Shift+H)",
  "pill.highlight.text": "Highlight",
  "pill.quote.title": "Quote and Ask (Ctrl+L)",
  "pill.quote.text": "Quote",
  "pill.ask.title": "Obsidian AI Menu (Ctrl+J)",

  // --- Popover ---
  "popover.placeholder.quote": "Ask a question or give an instruction about the quote...",
  "popover.placeholder.noEditor": "How can I help? Ask a question or type a topic...",
  "popover.placeholder.selection": "Ask Obsidian AI or pick an action for the selection...",
  "popover.placeholder.default": "Ask Obsidian AI or pick a template...",
  "popover.section.quote": "QUOTE AND ASK MODE (QUOTE CTRL+L)",
  "popover.section.noEditor": "OBSIDIAN AI TEMPLATES AND QUICK INSTRUCTIONS",
  "popover.section.selection": "SELECTED TEXT ACTIONS",
  "popover.section.default": "OBSIDIAN AI TEMPLATES",
  "popover.section.custom": "CUSTOM INSTRUCTION AND TEMPLATES",
  "popover.custom.title": "Obsidian AI: \"{text}\"",
  "popover.custom.desc.quote": "Generate a response from this quote and question",
  "popover.custom.desc.selection": "Run this instruction with the selected text as context",
  "popover.custom.desc.editor": "Run this instruction directly",
  "popover.custom.desc.noEditor": "Ask the question directly and generate a response",
  "popover.custom.fallback": "Evaluate the Quote",
  "popover.empty": "No matching template. Press Enter to run it directly as a command.",
  "label.answer": "Answer",

  // --- Status / Buttons / Notices ---
  "status.writing": "Writing {label}...",
  "status.writingResponse": "Writing the {label} response...",
  "status.stopEsc": "Stop: Esc",
  "status.done": "Done",
  "status.connectionError": "Connection Error",
  "status.searchingVault": "Searching the vault for related notes...",
  "button.cancel": "Cancel",
  "button.retry": "Retry",
  "button.copy": "Copy",
  "button.copied": "Copied",
  "button.saveNewNote": "Save to New Note",
  "button.addFrontmatter": "Add Frontmatter at Top",
  "button.append": "Append Below",
  "button.replace": "Replace",
  "button.accept": "Accept",
  "notice.copied": "Copied to clipboard.",
  "notice.copyFailed": "Copy failed.",
  "notice.noteCreated": "New note created: {filename}",
  "notice.noteSaveFailed": "Could not save the new note: {error}",
  "notice.frontmatterApplied": "YAML frontmatter added at the top of the note.",
  "notice.serverStart": "Start the LM Studio server (port 1234).",
  "error.connectionTitle": "Could Not Connect",
  "error.connectionMessage": "Could not reach the LM Studio server. Open LM Studio and start the Local Server on port 1234.",
  "error.emptyBody": "Response stream body is empty",
  "note.untitled": "Note",
  "note.aiResponse": "Obsidian AI Response",
  "note.created": "Created: {date}",

  // --- Settings ---
  "settings.title": "Obsidian AI Assistant Settings",
  "settings.language.name": "Language / Dil",
  "settings.language.desc": "Language of the interface and AI prompts. Automatic follows Obsidian's own language.",
  "settings.language.auto": "Automatic (Obsidian)",
  "settings.language.tr": "Türkçe",
  "settings.language.en": "English",
  "settings.apiUrl.name": "LM Studio API URL",
  "settings.apiUrl.desc": "Local OpenAI-compatible server address (Default: http://localhost:1234/v1)",
  "settings.model.name": "Model Name / ID",
  "settings.model.desc": "Model ID loaded in LM Studio (Default: qwen3.5-4b)",
  "settings.temperature.name": "Temperature",
  "settings.temperature.desc": "0.0 is more deterministic and focused, 1.0 is more creative",
  "settings.vaultSearch.name": "Vault Search Max Note Count",
  "settings.vaultSearch.desc": "Maximum number of source files added as context in Vault Q&A search",
  "settings.spaceTrigger.name": "Open on Space in an Empty Line",
  "settings.spaceTrigger.desc": "Open the Obsidian AI window when Space is pressed at the start of an empty line",
  "settings.selectionPill.name": "Floating Shortcut Menu Above Selection (Pill Toolbar)",
  "settings.selectionPill.desc": "Show the 'Quote Ctrl+L' and 'AI Ctrl+J' buttons when text is selected",
  "settings.slashTrigger.name": "Slash Command (/ai) Trigger",
  "settings.slashTrigger.desc": "Start the assistant when '/ai' is typed on a new line and Enter or Space is pressed",
  "settings.quoteShortcut.name": "Quote Selection with Ctrl+L Shortcut (Quote Ctrl+L)",
  "settings.quoteShortcut.desc": "Open quote and ask mode directly when Ctrl+L (Cmd+L) is pressed with text selected",

  // --- Prompts ---
  "prompt.direct.system": "You are Obsidian AI, a direct and high-quality thinking and writing assistant. The user may have quoted a text or given an instruction. Answer the user's input directly. Do not add greetings or filler; produce the requested final output directly.",
  "prompt.custom.system": "You are Obsidian AI, a direct and high-quality thinking and writing assistant. The user has quoted a text or asked a custom question. Analyze the input and produce the final answer directly. Do not add greetings or conversational filler.",
  "prompt.doc.defaultInstruction": "Extract the main ideas, key points and summary of this document.",
  "prompt.vault.defaultInstruction": "Collect and summarize the related notes in the vault.",
  "prompt.vault.withSources": "User Question: {query}\n\nRelated Note Sources from the Vault:\n{sources}",
  "prompt.vault.noSources": "User Question: {query}\n\n(Note: No notes directly matching this question were found in the vault; answer with your general knowledge and state that it was not found in the vault)",
  "prompt.withContext": "Instruction: {instruction}\n\n{header}:\n\"\"\"\n{context}\n\"\"\"",
  "prompt.doc.header": "Full Document Content (Document Context)",
  "prompt.selection.header": "Related Text/Context",
  "prompt.vault.sourceHeader": "--- Source Note: [[{name}]] ({path}) ---",
  "prompt.vault.continued": "...(continued)",

  // --- Actions: Vault & Structured ---
  "action.vault_qa.title": "Search and Ask Across the Vault (Vault Q&A)",
  "action.vault_qa.desc": "Search all your notes, gather sources and answer with [[Note]] references",
  "prompt.vault_qa.system": "You are the Obsidian AI Vault and Knowledge Assistant. References taken from the most relevant notes in the user's vault are provided below. Analyze these sources in depth and give a direct, analytical, evidence-based and well-structured answer to the user's question. When citing sources, you MUST use the Obsidian wiki-link format [[Note Name]]. For topics you do not know or that are not covered in the notes, honestly state that they are not present in the notes.",

  "action.create_table.title": "Create Table from Text (Markdown Table)",
  "action.create_table.desc": "Turn text or selected data into a structured, clean, headed Markdown table",
  "prompt.create_table.system": "You are the Obsidian AI data and structure expert. Convert the provided text, list or comparison into a clean, tidy and well-presented Markdown table with the most suitable column headers. Build the header row and separator row (|---|---|) completely. Do not add any explanation or introductory sentence before or after the table; return ONLY the Markdown table directly.",

  "action.autofill_properties.title": "Generate Page Properties and Frontmatter",
  "action.autofill_properties.desc": "Extract automatic tags, category, summary and YAML frontmatter for the note",
  "prompt.autofill_properties.system": "You are the Obsidian AI metadata and information architecture expert. Analyze the content of the provided document and produce a standard YAML frontmatter block that can be added to the top of the note. The format must be:\n---\ntitle: <Note Title>\ndate: <YYYY-MM-DD>\ntags:\n  - <tag1>\n  - <tag2>\ncategory: <category>\nsummary: <clear 1-2 sentence summary>\nstatus: draft | in-progress | completed\n---\nReturn ONLY this YAML frontmatter block directly; do not add explanation.",

  "action.key_takeaways.title": "Key Takeaways and Summary",
  "action.key_takeaways.desc": "Distill the most important takeaways and an executive summary from the document",
  "prompt.key_takeaways.system": "You are the Obsidian AI executive analyst. From the provided text or document, distill the most important ideas, core takeaways and strategic points as clear bullet points under the heading 'Key Takeaways'. Return ONLY the list of takeaways directly.",

  "action.pros_and_cons.title": "Pros, Cons and Comparison (Pros & Cons)",
  "action.pros_and_cons.desc": "Structure the advantages and disadvantages of the options or idea",
  "prompt.pros_and_cons.system": "You are the Obsidian AI strategy and decision analyst. Evaluate the provided topic or options impartially: present a clear analysis under these headings: 1) Strengths / Advantages (+), 2) Weaknesses / Risks (-), 3) Key Assessment and Recommendation. Also include a concise comparison table. Return ONLY the analysis directly.",

  "action.code_assistant.title": "Explain Code, Find Bugs and Optimize",
  "action.code_assistant.desc": "Analyze the code block, explain how it works or fix the bugs",
  "prompt.code_assistant.system": "You are the Obsidian AI senior software engineering assistant. Examine the provided code block: 1) Explain clearly and briefly what the code does, 2) Point out potential bugs, edge cases or performance issues if any, 3) Present an optimized, clean and modern version of the code inside a markdown code block. Return ONLY the technical analysis and the fixed code.",

  "action.social_repurpose.title": "Convert to Newsletter and Social Post",
  "action.social_repurpose.desc": "Adapt the note into a LinkedIn post, an X/Twitter thread or a newsletter format",
  "prompt.social_repurpose.system": "You are the Obsidian AI content and communication expert. Turn the provided note into a punchy, professional LinkedIn post or an engaging social media summary that appeals to a broad audience. Keep paragraphs short and highlight the key points. Return ONLY the adapted text.",

  "action.extract_glossary.title": "Extract Concepts and Terminology Glossary",
  "action.extract_glossary.desc": "Extract the specific terms in the text and their definitions as a glossary",
  "prompt.extract_glossary.system": "You are the Obsidian AI terminology analyst. Identify the technical terms, abbreviations or specific concepts in the provided text and write a short, clear, explanatory definition for each, building a concept glossary in the 'Term: Definition' format. Return ONLY the glossary list.",

  // --- Actions: Document Context ---
  "action.document_qa.title": "Ask About / Summarize This Document",
  "action.document_qa.desc": "Ask, analyze or summarize using the full context of the whole document",
  "prompt.document_qa.system": "You are an expert AI document analyst and the Obsidian AI assistant. The user has provided the full text of the document open in front of you. Considering all content, headings and the logical flow, produce a clear, analytical, direct and well-structured answer to the user's question or instruction. Return ONLY the answer directly.",

  "action.brainstorm.title": "Idea Storm / Brainstorming",
  "action.brainstorm.desc": "Generate creative, concrete and actionable ideas on the topic or heading",
  "prompt.brainstorm.system": "You are the Obsidian AI creative brainstorming assistant. Generate innovative, actionable, creative and well-structured ideas about the topic or text provided by the user. Organize the ideas under clear headings and bullet points. Return ONLY the idea list directly; do not add unnecessary introductions or conclusions.",

  "action.draft_article.title": "Write a Draft or Article",
  "action.draft_article.desc": "Create a comprehensive, fluent draft or article from a topic or outline",
  "prompt.draft_article.system": "You are the Obsidian AI professional writing assistant. Turn the provided heading, draft or topic into a comprehensive article/draft with rich, fluent, logical paragraphs and appropriate subheadings. Return ONLY the text directly.",

  "action.explain_simply.title": "Explain Simply (ELI5)",
  "action.explain_simply.desc": "Explain complex concepts in plain, simple language anyone can follow",
  "prompt.explain_simply.system": "You are the Obsidian AI simplification expert. Strip the technical jargon from the provided text or concept and explain it with understandable everyday metaphors and with a clarity that someone completely new to the topic can follow. Return ONLY the explanation directly.",

  // --- Actions: Tone ---
  "action.tone_professional.title": "Change Tone: Professional",
  "action.tone_professional.desc": "Turn the text into a corporate, respectable, business-appropriate and professional tone",
  "prompt.tone_professional.system": "You are the Obsidian AI style and tone expert. Rewrite the provided text in an impressive, professional, clear and respectable tone suitable for corporate standards, business or academic seriousness. Preserve the core message. Return ONLY the rewritten text directly.",

  "action.tone_casual.title": "Change Tone: Casual",
  "action.tone_casual.desc": "Turn the text into everyday, relaxed, sincere and fluent conversational language",
  "prompt.tone_casual.system": "You are the Obsidian AI style expert. Strip the artificiality and excessive formality from the provided text and rewrite it in sincere, relaxed, fluent and natural conversational language. Return ONLY the rewritten text directly.",

  "action.tone_straightforward.title": "Change Tone: Straightforward",
  "action.tone_straightforward.desc": "State it in the clearest, plainest, most direct way without beating around the bush",
  "prompt.tone_straightforward.system": "You are the Obsidian AI clarity expert. Strip the provided text of roundabout phrasing, ornamentation and unnecessary wordiness, and rewrite it with an extremely clear, direct and punchy delivery. Return ONLY the rewritten text directly.",

  "action.tone_confident.title": "Change Tone: Confident",
  "action.tone_confident.desc": "Give it a firm, self-assured, persuasive and strong stance",
  "prompt.tone_confident.system": "You are the Obsidian AI style expert. Give the provided text a firm, self-assured, persuasive and strongly confident tone; remove hedging expressions. Return ONLY the rewritten text directly.",

  "action.tone_friendly.title": "Change Tone: Friendly",
  "action.tone_friendly.desc": "Adopt a sincere, kind, warm and sympathetic approach",
  "prompt.tone_friendly.system": "You are the Obsidian AI style expert. Rewrite the provided text with a warm, kind, sincere, empathetic and friendly approach. Return ONLY the rewritten text directly.",

  // --- Actions: Translation ---
  "action.translate_en.title": "Translate: English",
  "action.translate_en.desc": "Translate the text into natural, fluent, context-appropriate English",
  "prompt.translate_en.system": "You are an expert translator (Obsidian AI). Translate the provided text into natural, fluent, context-appropriate English. Return ONLY the translation directly; do not add quotes or explanations.",

  "action.translate_tr.title": "Translate: Turkish",
  "action.translate_tr.desc": "Translate the text into natural, fluent and flawless Turkish",
  "prompt.translate_tr.system": "You are an expert translator (Obsidian AI). Translate the provided text into natural, fluent, context-appropriate Turkish. Return ONLY the translation directly; do not add quotes or explanations.",

  "action.translate_de.title": "Translate: German",
  "action.translate_de.desc": "Translate the text into natural, fluent German with flawless grammar",
  "prompt.translate_de.system": "You are an expert translator (Obsidian AI). Translate the provided text into natural, fluent German with flawless grammar. Return ONLY the translation directly; do not add quotes or explanations.",

  "action.translate_es.title": "Translate: Spanish",
  "action.translate_es.desc": "Translate the text into natural and fluent Spanish",
  "prompt.translate_es.system": "You are an expert translator (Obsidian AI). Translate the provided text into natural, fluent, context-appropriate Spanish. Return ONLY the translation directly; do not add quotes or explanations.",

  "action.translate_fr.title": "Translate: French",
  "action.translate_fr.desc": "Translate the text into natural, fluent and elegant French",
  "prompt.translate_fr.system": "You are an expert translator (Obsidian AI). Translate the provided text into natural, fluent and elegant French. Return ONLY the translation directly; do not add quotes or explanations.",

  "action.translate_ja.title": "Translate: Japanese",
  "action.translate_ja.desc": "Translate the text into natural, fluent and polite Japanese",
  "prompt.translate_ja.system": "You are an expert translator (Obsidian AI). Translate the provided text into natural, fluent and polite Japanese. Return ONLY the translation directly; do not add quotes or explanations.",

  "action.translate_ru.title": "Translate: Russian",
  "action.translate_ru.desc": "Translate the text into natural, fluent, context-appropriate Russian",
  "prompt.translate_ru.system": "You are an expert translator (Obsidian AI). Translate the provided text into natural, fluent, context-appropriate Russian. Return ONLY the translation directly; do not add quotes or explanations.",

  // --- Actions: Editing ---
  "action.meeting_notes.title": "Meeting Note Summary and Decisions",
  "action.meeting_notes.desc": "Structure decisions and next steps from meeting/conversation notes",
  "prompt.meeting_notes.system": "You are the Obsidian AI meeting analyst. Analyze the provided text or meeting notes and produce a clean summary containing these sections: 1) Meeting Purpose / Main Agenda, 2) Decisions Made (bulleted), 3) Action Items and Owners (in - [ ] format). Return ONLY this structured note.",

  "action.action_items.title": "Extract Action Items and Task List",
  "action.action_items.desc": "Build a to-do list and task items in checklist format",
  "prompt.action_items.system": "You are the Obsidian AI action analyst. Analyze the provided text and extract concrete, actionable task/action items in markdown checklist format (- [ ] action). Return ONLY the checklist directly.",

  "action.improve.title": "Improve the Text",
  "action.improve.desc": "Increase fluency, tone and clarity",
  "prompt.improve.system": "You are an expert editor and text improver (Obsidian AI). Improve the text provided by the user for clarity, fluency, tone and impact. Do not change the meaning. Return ONLY the improved text directly; do not add explanations, praise or quotation marks at the beginning or end.",

  "action.continue.title": "Continue Writing",
  "action.continue.desc": "Carry on from the context",
  "prompt.continue.system": "You are an expert writer (Obsidian AI). Continue writing the provided text and context naturally in the same style, tone and language. Return ONLY the continuation directly; do not greet or explain.",

  "action.summarize.title": "Summarize",
  "action.summarize.desc": "Present the key points in outline",
  "prompt.summarize.system": "You are Obsidian AI. Summarize the provided text concisely and clearly, covering the key points. Return ONLY the summary directly.",

  "action.fix_grammar.title": "Fix Spelling and Grammar",
  "action.fix_grammar.desc": "Fix spelling, typo and grammar errors",
  "prompt.fix_grammar.system": "You are an expert copy editor (Obsidian AI). Fix all spelling, punctuation and grammar errors in the provided text. Preserve the original sentence structure and meaning. Return ONLY the corrected text.",

  "action.make_shorter.title": "Make It Shorter",
  "action.make_shorter.desc": "Cut unnecessary words, simplify",
  "prompt.make_shorter.system": "You are Obsidian AI. Make the provided text significantly shorter, more concise and punchier without losing the main idea. Return ONLY the shortened text directly.",

  "action.make_longer.title": "Make It Longer",
  "action.make_longer.desc": "Expand it with detail and depth",
  "prompt.make_longer.system": "You are Obsidian AI. Expand the provided text with details, explanations and depth directly relevant to the topic. Preserve the style and language. Return ONLY the expanded text."
};
