import type { LangPref } from "./i18n";

export interface SubagentInfo {
  title: string;
  path: string;
}

export interface SubagentGroup {
  readmePath: string;
  items: SubagentInfo[];
}

export interface Session {
  date: string;
  agent: string;
  project: string;
  folder: string;
  title: string;
  chat_file: string;
  rel_path: string;
  msg_count?: number;
  has_session_log?: boolean;
  hay?: string;
  [key: string]: any;
}

export type Metric = [string, string];

export interface Highlight {
  id: string;
  rel_path: string;
  session_path: string;
  folder?: string;
  project?: string;
  agent?: string;
  date?: string;
  title?: string;
  text: string;
  line: number;
  created_at?: number;
}

export type Heatmap = string;

export interface DailyUsage {
  date: string;
  tokens: number;
  prompts: number;
}

export interface TokenBreakdown {
  input: number;
  output: number;
  cache: number;
  total: number;
  messages?: number;
  prompts?: number;
  sessionId?: string;
  models?: string[];
}

export interface ModelUsage {
  model: string;
  displayName: string;
  provider: string;
  calls: number;
  sessions: number;
  input: number;
  output: number;
  cache: number;
  total: number;
}

export interface PrismStats {
  sessions: number;
  messages: number;
  prompts: number;
  inputTokens: number;
  outputTokens: number;
  cacheTokens: number;
  totalTokens: number;
  mainTokens: number;
  swarmTokens: number;
  activeDays: number;
  peakDate: string;
  cacheHitRate: number | null;
  favoriteModel: ModelUsage | null;
  models: ModelUsage[];
  dailyTokens: Map<string, number>;
  dailyPrompts: Map<string, number>;
  dailyMessages: Map<string, number>;
}

export type PrismTab = "overview" | "models" | "quotas";
export type TimeRange = "all" | "30d" | "7d";

export interface QuotaWindow {
  label: string;
  usedPercent: number;
  resetsAt?: string;
}

export type QuotaProviderId = "claude" | "codex" | "antigravity";

export interface AccountProfile {
  id: string;
  provider: QuotaProviderId;
  label: string;
  enabled: boolean;
  configPath?: string;
  sessionKey?: string;
}

export interface ProviderQuota {
  id: QuotaProviderId;
  accountId?: string;
  memoryKey?: string;
  name: string;
  accountLabel?: string;
  plan?: string;
  mode?: "used" | "remaining";
  status: "ok" | "cached" | "error" | "missing";
  isActive?: boolean;
  isMemory?: boolean;
  error?: string;
  windows: QuotaWindow[];
  updatedAt: number;
}

export interface RememberedQuotaAccount {
  key: string;
  id: QuotaProviderId;
  accountId: string;
  accountLabel?: string;
  name: string;
  plan?: string;
  mode?: "used" | "remaining";
  windows: QuotaWindow[];
  updatedAt: number;
}

export interface CockpitState {
  q: string;
  agent: string;
  category?: string;
  project: string;
  view: "stream" | "lanes" | string;
  heat: number;
  chartRange?: 7 | 30;
  prismTab?: PrismTab;
  timeRange?: TimeRange;
  highlightsOnly: boolean;
  order: "desc" | "asc" | string;
}

export interface FilterOptions {
  q?: string;
  agent?: string;
  category?: string;
  project?: string;
  highlightsOnly?: boolean;
  highlightedSet?: Set<string>;
  order?: "desc" | "asc" | string;
}

export interface DayGroup {
  date: string;
  items: Session[];
}

export type MemoryProviderId = "opencode" | "codex" | "gemini" | "anthropic" | "openai" | "lmstudio" | "local";

export interface AICockpitSettings {
  language: LangPref;
  memoryProvider?: MemoryProviderId;
  memoryModel?: string;
  memoryApiKeys?: Partial<Record<MemoryProviderId, string>>;
  memoryCharLimits?: Partial<Record<MemoryProviderId, number>>;
  memoryBaseUrl?: string;
  // Legacy fields kept optional for backward compatibility
  memoryOpencodeModel?: string;
  memoryLocalUrl?: string;
  memoryLocalModel?: string;
}

export interface CockpitConstants {
  VIEW_TYPE: string;
  SESSIONS_FILE: string;
  HIGHLIGHTS_FILE: string;
  TIMELINE_FILE: string;
  ACTIVITY_FILE: string;
  POLL_MS: number;
  DAY_CHUNK: number;
  METRICS: [string, string][];
  SVG_HIGHLIGHTER: string;
  SVG_PEN: string;
  SVG_ARROW_DOWN: string;
  SVG_ARROW_UP: string;
  parseSessions: (raw: string) => Session[];
  parseHeatmaps: (md: string) => Heatmap[];
  parseMetrics: (md: string) => Metric[];
  parseDailyActivity: (md: string) => DailyUsage[];
  parseTokenAmount: (raw: string) => number;
  parseHighlights: (raw: string) => Highlight[];
  findSessionForFile: (sessions: Session[], filePath: string) => Session | null;
  agentClass: (agent: string) => string;
  readableDate: (d: string) => string;
  filterSessions: (all: Session[], options: FilterOptions) => Session[];
}
