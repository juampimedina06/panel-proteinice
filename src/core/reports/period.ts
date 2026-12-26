import { isDay, shiftDay } from '../orders/dates.ts';

export const PERIODS = ['hoy', '7', '30', 'mes', 'rango'] as const;
export type Period = (typeof PERIODS)[number];

export const PERIOD_LABEL: Record<Period, string> = {
  hoy: 'Hoy', '7': 'Últimos 7 días', '30': 'Últimos 30 días', mes: 'Este mes', rango: 'Elegir fechas',
};

/** A custom range longer than this is rejected: the daily chart and table stop being readable. */
export const MAX_DAYS = 366;

/** Inclusive Cordoba calendar days, YYYY-MM-DD. */
export interface Range {
  from: string;
  to: string;
}

export function parsePeriod(value: string | null): Period {
  return PERIODS.find((period) => period === value) ?? '7';
}

export function dayCount({ from, to }: Range): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000) + 1;
}

/** `today` is the Cordoba day. Null when a custom range is missing, inverted or too long. */
export function periodRange(period: Period, today: string, from: string | null, to: string | null): Range | null {
  switch (period) {
    case 'hoy':
      return { from: today, to: today };
    case '7':
      return { from: shiftDay(today, -6), to: today };
    case '30':
      return { from: shiftDay(today, -29), to: today };
    case 'mes':
      return { from: `${today.slice(0, 8)}01`, to: today };
    case 'rango': {
      if (!from || !to || !isDay(from) || !isDay(to) || from > to) return null;
      return dayCount({ from, to }) > MAX_DAYS ? null : { from, to };
    }
  }
}

/** The same number of days immediately before the range. */
export function previousRange(range: Range): Range {
  const days = dayCount(range);
  return { from: shiftDay(range.from, -days), to: shiftDay(range.from, -1) };
}
