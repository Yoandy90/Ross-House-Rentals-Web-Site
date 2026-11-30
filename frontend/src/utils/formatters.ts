import i18n from '../i18n';

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;
const HAS_TIMEZONE = /(Z|[+-]\d{2}:?\d{2})$/i;

/**
 * Parse a date string coming from the API.
 * - "2026-12-01" is a calendar date: build it at local midnight, because
 *   `new Date('2026-12-01')` is UTC midnight and shows as Nov 30 in Texas.
 * - "2026-11-30T03:05:00" (no zone) is what the backend writes with
 *   datetime.utcnow(): treat it as UTC, not as local time.
 */
export function parseServerDate(value: string | number | Date | null | undefined): Date {
  if (value instanceof Date) return value;
  if (value === null || value === undefined || value === '') return new Date(NaN);
  if (typeof value === 'number') return new Date(value);
  const str = String(value).trim();
  const dateOnly = DATE_ONLY.exec(str);
  if (dateOnly) {
    return new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]));
  }
  if (str.includes('T') && !HAS_TIMEZONE.test(str)) {
    return new Date(`${str}Z`);
  }
  return new Date(str);
}

export function formatDate(dateStr: string, locale: string = i18n.language || 'es'): string {
  if (!dateStr) return '';
  try {
    const date = parseServerDate(dateStr);
    return date.toLocaleDateString(locale === 'es' ? 'es-US' : 'en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

export function formatShortDate(dateStr: string, locale: string = i18n.language || 'es'): string {
  if (!dateStr) return '';
  try {
    const date = parseServerDate(dateStr);
    return date.toLocaleDateString(locale === 'es' ? 'es-US' : 'en-US', {
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

export function daysUntil(dateStr: string): number {
  if (!dateStr) return 0;
  const target = parseServerDate(dateStr);
  const now = new Date();
  const diff = target.getTime() - now.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function capitalize(str: string): string {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}
