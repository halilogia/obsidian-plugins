import type { App } from "obsidian";
import type { ObsidianAISettings } from "./types";
import { searchVault } from "./vault_search";
import { t } from "./i18n";

export interface PromptBuildOptions {
  app: App;
  settings: ObsidianAISettings;
  userInstruction: string;
  displayLabel: string;
  isDocContext: boolean;
  isVaultContext: boolean;
  contextText: string;
  onStatusChange?: (status: string) => void;
}

export interface StreamCompletionOptions {
  settings: ObsidianAISettings;
  systemPrompt: string;
  promptContent: string;
  signal: AbortSignal;
  onChunk: (delta: string) => void;
}

/** Strip `<think>...</think>` reasoning tags from model output. */
export function sanitizeModelOutput(text: string): string {
  if (!text) return "";
  const clean = text.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
  return clean || text;
}

/** Build the user prompt string, optionally grounding with vault search or document/selection context. */
export async function buildPromptContent(opts: PromptBuildOptions): Promise<string> {
  const { app, settings, userInstruction, displayLabel, isDocContext, isVaultContext, contextText, onStatusChange } = opts;

  if (isVaultContext) {
    onStatusChange?.(t("status.searchingVault"));
    const queryToSearch = userInstruction.replace(/^.*?:\s*/, "");
    const vaultContext = await searchVault(app, queryToSearch, settings.vaultSearchMaxFiles || 4);
    onStatusChange?.(t("status.writingResponse", { label: displayLabel }));

    if (vaultContext && vaultContext.trim()) {
      return t("prompt.vault.withSources", { query: userInstruction, sources: vaultContext });
    }
    return t("prompt.vault.noSources", { query: userInstruction });
  }

  if (contextText && contextText.trim()) {
    const header = isDocContext ? t("prompt.doc.header") : t("prompt.selection.header");
    return t("prompt.withContext", {
      instruction: userInstruction,
      header,
      context: contextText.trim()
    });
  }

  return userInstruction;
}

/** Stream a chat completion from the configured OpenAI-compatible endpoint. */
export async function streamChatCompletion(opts: StreamCompletionOptions): Promise<void> {
  const { settings, systemPrompt, promptContent, signal, onChunk } = opts;
  const apiUrl = (settings.apiUrl || "http://localhost:1234/v1").replace(/\/+$/, "");
  const endpoint = `${apiUrl}/chat/completions`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: settings.model || "qwen3.5-4b",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: promptContent }
      ],
      temperature: settings.temperature ?? 0.7,
      stream: true
    }),
    signal
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status} (${response.statusText})`);
  }

  if (!response.body) {
    throw new Error(t("error.emptyBody"));
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith(":")) continue;
      if (trimmed === "data: [DONE]") break;
      if (trimmed.startsWith("data: ")) {
        try {
          const data = JSON.parse(trimmed.slice(6));
          const delta = data.choices?.[0]?.delta?.content || "";
          if (delta) {
            onChunk(delta);
          }
        } catch (jsonErr: any) {
          console.debug("[Obsidian AI] SSE JSON parça ayrıştırma:", jsonErr.message);
        }
      }
    }
  }
}
