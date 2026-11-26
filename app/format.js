// Hearthbook — formatting helpers: money, dates, month keys.
// No locale surprises, no network: everything is hand-rolled.

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** €1,234 or €1,234.56 — cents only when present, minus sign is a true U+2212. */
export function money(n, { signed = false } = {}) {
  const neg = n < -0.004;
  const abs = Math.abs(n);
  const cents = Math.round(abs * 100) % 100;
  const whole = Math.floor(abs + 0.005);
  const s = whole.toLocaleString('en-US') + (cents ? '.' + String(cents).padStart(2, '0') : '');
  if (neg) return '\u2212€' + s;
  if (signed) return '+€' + s;
  return '€' + s;
}

/** '2026-11' -> 'November 2026' */
export function monthTitle(mk) {
  const [y, m] = mk.split('-').map(Number);
  return MONTH_NAMES[m - 1] + ' ' + y;
}

/** '2026-11' -> 'November' */
export function monthName(mk) {
  const [, m] = mk.split('-').map(Number);
  return MONTH_NAMES[m - 1];
}

export function monthShort(mk) {
  const [y, m] = mk.split('-').map(Number);
  return MONTH_NAMES[m - 1].slice(0, 3) + ' ' + String(y).slice(2);
}

/** 'YYYY-MM-DD' -> 'Mon 11/26' style: 'Fri, Nov 26' */
export function dayLabel(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return DAY_NAMES[dt.getUTCDay()] + ', ' + MONTH_NAMES[m - 1].slice(0, 3) + ' ' + d;
}

export function shortDate(dateStr) {
  const [, m, d] = dateStr.split('-').map(Number);
  return MONTH_NAMES[m - 1].slice(0, 3) + ' ' + d;
}

/** 'YYYY-MM' -> 'YYYY-MM-01' */
export function monthStart(mk) {
  return mk + '-01';
}

/** 'YYYY-MM' -> last day of that month, as 'YYYY-MM-DD'. */
export function monthEnd(mk) {
  const [y, m] = mk.split('-').map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return mk + '-' + String(last).padStart(2, '0');
}

/** 'YYYY-MM' -> previous or next month key. */
export function shiftMonth(mk, delta) {
  const [y, m] = mk.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + delta, 1));
  return dt.getUTCFullYear() + '-' + String(dt.getUTCMonth() + 1).padStart(2, '0');
}

/** '2026-11-26' -> 'Nov 26' */
export function dueLabel(mk, dayNum) {
  return shortDate(mk + '-' + String(dayNum).padStart(2, '0'));
}

/** percent with one decimal: 0.837 -> '83.7' */
export function pct(n) {
  const v = Math.round(n * 1000) / 10;
  return v.toLocaleString('en-US', { maximumFractionDigits: 1 });
}

/** '2d' / 'today' / '3w' style compact duration from days. */
export function inDays(days) {
  if (days === 0) return 'today';
  if (days === 1) return 'tomorrow';
  if (days > 1 && days < 7) return 'in ' + days + ' days';
  if (days >= 7) return 'in ' + Math.round(days / 7) + ' wk';
  return Math.abs(days) + ' d ago';
}

export function todayISO() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
