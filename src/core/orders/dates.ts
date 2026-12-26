import { TZDate } from '@date-fns/tz';
import { addDays, format } from 'date-fns';

export const TIME_ZONE = 'America/Argentina/Cordoba';

export function isDay(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [, year, month, day] = match.map(Number) as [number, number, number, number];
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function startOfCordobaDay(day: string, offsetDays = 0): string {
  const [year, month, date] = day.split('-').map(Number) as [number, number, number];
  const start = new TZDate(year, month - 1, date, TIME_ZONE);
  return new Date(addDays(start, offsetDays).getTime()).toISOString();
}

/** Inclusive calendar days in Cordoba as a half-open UTC interval. */
export function dayBounds(from: string | null, to: string | null): { gte: string | null; lt: string | null } {
  return {
    gte: from ? startOfCordobaDay(from) : null,
    lt: to ? startOfCordobaDay(to, 1) : null,
  };
}

export function formatDateTime(iso: string): string {
  return format(new TZDate(new Date(iso).getTime(), TIME_ZONE), 'dd/MM/yyyy HH:mm');
}

/** Today's calendar day in Cordoba, as YYYY-MM-DD. */
export function today(now: number): string {
  return format(new TZDate(now, TIME_ZONE), 'yyyy-MM-dd');
}

/** Calendar arithmetic on YYYY-MM-DD days, free of time zones. */
export function shiftDay(day: string, days: number): string {
  const [year, month, date] = day.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(year, month - 1, date + days)).toISOString().slice(0, 10);
}

const WEEKDAYS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

/** "lun 05/01". */
export function formatDay(day: string): string {
  const [year, month, date] = day.split('-').map(Number) as [number, number, number];
  const weekday = WEEKDAYS[new Date(Date.UTC(year, month - 1, date)).getUTCDay()];
  return `${weekday} ${String(date).padStart(2, '0')}/${String(month).padStart(2, '0')}`;
}

/** Short relative age for cards: "recién", "hace 12 min", "hace 2 h 5 min", "hace 3 días". */
export function elapsed(iso: string, now: number): string {
  const minutes = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60_000));
  if (minutes < 1) return 'recién';
  if (minutes < 60) return `hace ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    const rest = minutes % 60;
    return rest === 0 ? `hace ${hours} h` : `hace ${hours} h ${rest} min`;
  }
  const days = Math.floor(hours / 24);
  return days === 1 ? 'hace 1 día' : `hace ${days} días`;
}
