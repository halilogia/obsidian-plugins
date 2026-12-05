import os from 'node:os';
import path from 'node:path';
import type { LangPref } from './i18n';

export interface GravityHubSettings {
  /** Folder scanned for repositories. */
  rootPath: string;
  /** Also list project folders without `.git` (legacy, unversioned folders are always discovered now). */
  includeUnversioned: boolean;
  /** Folder names treated as archives (case-insensitive). */
  archiveFolders: string[];
  /** Interface language preference. */
  language: LangPref;
}

export const DEFAULT_ROOT = process.env.GRAVITYHUB_ROOT
  ? path.resolve(process.env.GRAVITYHUB_ROOT)
  : path.join(os.homedir(), 'Desktop', 'github');

export const DEFAULT_ARCHIVE_FOLDERS = ['Archives', 'Archive', 'Arşiv', 'arsiv', 'eski-projeler'];

export const DEFAULT_SETTINGS: GravityHubSettings = {
  rootPath: DEFAULT_ROOT,
  includeUnversioned: false,
  archiveFolders: DEFAULT_ARCHIVE_FOLDERS,
  language: 'auto',
};
