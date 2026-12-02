import type { CurrencyCode } from '../types/gym';

export const DEFAULT_CURRENCY: CurrencyCode = 'LKR';
export const DEFAULT_LOCALE = 'en-LK';
export const DEFAULT_TIMEZONE = 'Asia/Colombo';

const CURRENCY_LOCALES: Record<CurrencyCode, string> = {
  LKR: 'en-LK',
  USD: 'en-US',
  EUR: 'de-DE',
  GBP: 'en-GB',
  CAD: 'en-CA',
  AUD: 'en-AU',
  INR: 'en-IN',
};

export function formatCurrency(amount: number, currency: CurrencyCode = DEFAULT_CURRENCY): string {
  const safe = Number.isFinite(amount) ? amount : 0;

  if (currency === 'LKR') {
    try {
      const intl = new Intl.NumberFormat(DEFAULT_LOCALE, {
        style: 'currency',
        currency: 'LKR',
        currencyDisplay: 'symbol',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(safe);

      // Ensure consistent "Rs. 5,000.00" output when browser ICU renders "LKR 5,000.00" or "Rs 5,000.00"
      if (/^-?Rs\.\s?[\d,]+/.test(intl)) {
        return intl;
      }
    } catch {
      // Fallback below
    }

    const formattedNumber = new Intl.NumberFormat(DEFAULT_LOCALE, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Math.abs(safe));
    return `${safe < 0 ? '-' : ''}Rs. ${formattedNumber}`;
  }

  try {
    return new Intl.NumberFormat(CURRENCY_LOCALES[currency] || 'en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(safe);
  } catch {
    return `${currency} ${safe.toFixed(2)}`;
  }
}

export function formatDate(isoOrDate: string | undefined): string {
  if (!isoOrDate) return '—';
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(isoOrDate)
    ? `${isoOrDate}T12:00:00+05:30`
    : isoOrDate;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return isoOrDate;
  return parsed.toLocaleDateString(DEFAULT_LOCALE, {
    timeZone: DEFAULT_TIMEZONE,
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateTime(iso: string | undefined): string {
  if (!iso) return '—';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString(DEFAULT_LOCALE, {
    timeZone: DEFAULT_TIMEZONE,
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function formatTimeOnly(isoOrTime: string | undefined): string {
  if (!isoOrTime) return '—';
  if (/^\d{2}:\d{2}$/.test(isoOrTime)) {
    return isoOrTime;
  }
  const parsed = new Date(isoOrTime);
  if (Number.isNaN(parsed.getTime())) return isoOrTime;
  return parsed.toLocaleTimeString(DEFAULT_LOCALE, {
    timeZone: DEFAULT_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function getTodayISO(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: DEFAULT_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function addDaysISO(startDateStr: string, days: number): string {
  const datePart = startDateStr.slice(0, 10);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(datePart);
  if (match) {
    const [, y, m, d] = match;
    const utc = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d) + days));
    return utc.toISOString().slice(0, 10);
  }
  const parsed = new Date(startDateStr);
  if (Number.isNaN(parsed.getTime())) {
    return addDaysISO(getTodayISO(), days);
  }
  parsed.setUTCDate(parsed.getUTCDate() + days);
  return parsed.toISOString().slice(0, 10);
}

export function daysRemaining(expiryDateStr: string): number {
  const todayStr = getTodayISO();
  const expStr = expiryDateStr.slice(0, 10);
  const todayMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(todayStr);
  const expMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(expStr);
  if (todayMatch && expMatch) {
    const tUtc = Date.UTC(Number(todayMatch[1]), Number(todayMatch[2]) - 1, Number(todayMatch[3]));
    const eUtc = Date.UTC(Number(expMatch[1]), Number(expMatch[2]) - 1, Number(expMatch[3]));
    return Math.ceil((eUtc - tUtc) / (1000 * 60 * 60 * 24));
  }
  const today = new Date(todayStr);
  const expiry = new Date(expStr);
  if (Number.isNaN(expiry.getTime())) return 0;
  return Math.ceil((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function exportToCSV<T extends object>(rows: T[], filename: string): void {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]) as (keyof T)[];
  const escapeCell = (value: unknown): string => {
    const str = value === null || value === undefined ? '' : String(value);
    const neutralized = /^[=+\-@]/.test(str) ? `'${str}` : str;
    return `"${neutralized.replace(/"/g, '""')}"`;
  };
  const csv = [
    headers.map((h) => escapeCell(String(h))).join(','),
    ...rows.map((row) => headers.map((h) => escapeCell(row[h])).join(',')),
  ].join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`;
}
