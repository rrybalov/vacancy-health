import type { Availability, Source } from '../data/types';

const MIN = 60_000, HOUR = 60 * MIN, DAY = 24 * HOUR;

export function ago(at: number, now: number): string {
  const d = Math.max(0, now - at);
  if (d < MIN) return 'just now';
  if (d < HOUR) return `${Math.floor(d / MIN)} min ago`;
  if (d < DAY) return `${Math.floor(d / HOUR)}h ago`;
  const days = Math.floor(d / DAY);
  return days === 1 ? '1 day ago' : `${days} days ago`;
}

export const exactTime = (at: number) =>
  new Date(at).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

/** "today", "tomorrow", a weekday inside a week, otherwise a date. */
export function day(iso: string, now: number): string {
  const d = new Date(iso);
  const mid = (t: Date) => new Date(t.getFullYear(), t.getMonth(), t.getDate()).getTime();
  const days = Math.round((mid(d) - mid(new Date(now))) / DAY);
  if (days <= 0) return 'today';
  if (days === 1) return 'tomorrow';
  if (days < 7) return d.toLocaleDateString('en-US', { weekday: 'long' });
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export const SOURCE_LABEL: Record<Source, string> = {
  email: 'by email', ehr: 'by EHR report', portal: 'in the portal', caseworker: 'reported by a caseworker',
};

export function units(n: number, unit: 'bed' | 'intake'): string {
  if (unit === 'bed') return n === 1 ? 'bed' : 'beds';
  return n === 1 ? 'intake slot' : 'intake slots';
}

export function countPhrase(a: Pick<Availability, 'status' | 'open'>, unit: 'bed' | 'intake'): string {
  if (a.status === 'full') return 'Full';
  return a.open == null ? 'Open' : `${a.open} ${units(a.open, unit)} open`;
}

export const tel = (phone: string) => `tel:+1${phone.replace(/ ?x.*/, '').replace(/\D/g, '').replace(/^1(?=\d{10})/, '')}`;
export const website = (url: string) => (/^https?:\/\//.test(url) ? url : `https://${url}`);
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
