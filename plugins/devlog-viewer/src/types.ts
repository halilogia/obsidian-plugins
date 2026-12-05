// DevLog Viewer Tip Tanimlamalari
import { TFile } from "obsidian";

export interface GitFile {
  path: string;
  added?: number;
  deleted?: number;
}

export interface GitInfo {
  added: number;
  deleted: number;
  commits?: string[];
  files?: GitFile[];
}

export interface TelemetryInfo {
  prompts?: number;
  tokensBurned?: number;
  cost?: string;
  duration?: string;
  [key: string]: any;
}

export interface ReferenceItem {
  title?: string;
  url: string;
}

export interface MediaItem {
  url: string;
  caption?: string;
}

export interface DevLogMeta {
  id: string;
  project: string;
  occurredOn: string;
  dayNumber: number;
  entryNumber: number;
  headline: string;
  summary: string;
  tags: string[];
  references: ReferenceItem[];
  telemetry: TelemetryInfo;
  git: GitInfo;
  verification?: "verified" | "unverified" | string | null;
  outcome?: string | null;
  media: MediaItem[];
  isLearn?: boolean;
  [key: string]: any;
}

export interface DevLogEntry {
  meta: DevLogMeta;
  rawMarkdown: string;
  htmlContent: string;
  filePath: string;
  tfile?: TFile;
}

export interface FilterState {
  project?: string;
  tag?: string;
  query?: string;
  timeRange?: "week" | "month" | "year" | "all" | string;
  referenceDate?: Date;
}

export interface MetroEntry {
  id: string;
  project: string;
  dayNumber: number;
  entryNumber: number;
  headline: string;
}

export interface SearchModalState {
  isOpen: boolean;
  query: string;
  results: DevLogEntry[];
  selectedIndex: number;
}
