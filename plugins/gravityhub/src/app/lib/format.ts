import { getLang, t } from '../../i18n';

const locale = (): string => (getLang() === 'tr' ? 'tr-TR' : 'en-US');

const numberFormatters = new Map<string, Intl.NumberFormat>();
const dateFormatters = new Map<string, Intl.DateTimeFormat>();

function getNumberFormatter(loc: string): Intl.NumberFormat {
  let fmt = numberFormatters.get(loc);
  if (!fmt) {
    fmt = new Intl.NumberFormat(loc);
    numberFormatters.set(loc, fmt);
  }
  return fmt;
}

function getDateFormatter(loc: string): Intl.DateTimeFormat {
  let fmt = dateFormatters.get(loc);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat(loc, { dateStyle: 'medium', timeStyle: 'short' });
    dateFormatters.set(loc, fmt);
  }
  return fmt;
}

export function formatBytes(bytes: number): string {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** index;
  return `${value >= 10 || index === 0 ? Math.round(value) : value.toFixed(1)} ${units[index]}`;
}

export function timeAgo(iso: string | null): string {
  if (!iso) return t('common.unknown');
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return t('common.unknown');

  const diff = Date.now() - then;
  const minutes = Math.round(diff / 60000);
  const hours = Math.round(diff / 3600000);
  const days = Math.round(diff / 86400000);

  if (minutes < 1) return t('format.time.now');
  if (minutes < 60) return t('format.time.minutes', { count: minutes });
  if (hours < 24) return t('format.time.hours', { count: hours });
  if (days < 30) return t('format.time.days', { count: days });
  if (days < 365) return t('format.time.months', { count: Math.round(days / 30) });
  return t('format.time.years', { count: Math.round(days / 365) });
}

export function formatDate(iso: string | null): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return getDateFormatter(locale()).format(date);
}

export const formatNumber = (value: number): string => getNumberFormatter(locale()).format(value);

export function shortPath(path: string, max = 58): string {
  if (path.length <= max) return path;
  return `…${path.slice(path.length - max + 1)}`;
}
