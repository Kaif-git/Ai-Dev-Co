// Formatting and calendar helpers. No simulation logic lives here.
export const SAVE_VERSION = 4;
export const SAVE_KEY = 'ai-ceo-save-v4';
export const LEGACY_SAVE_KEYS = ['ai-ceo-save-v3'];
export const DAY_MS = 86400000;
export const HOURS_PER_DAY = 24;
export const START_DATE = Date.UTC(2027, 0, 4);
export const DAYS_PER_MONTH = 30;
export const DAYS_PER_QUARTER = 90;

export const fmt = (n, digits = 1) => {
  const a = Math.abs(n); const sign = n < 0 ? '−' : '';
  if (a >= 1e9) return `${sign}$${(a / 1e9).toFixed(digits)}B`;
  if (a >= 1e6) return `${sign}$${(a / 1e6).toFixed(digits)}M`;
  if (a >= 1e3) return `${sign}$${(a / 1e3).toFixed(digits)}K`;
  return `${sign}$${Math.round(a).toLocaleString()}`;
};
export const num = n => Math.round(n).toLocaleString('en-US');
export const pct = n => `${Math.round(n)}%`;
export const dateAt = day => new Date(START_DATE + day * DAY_MS);
export const dateLabel = (day, options = { month: 'short', day: 'numeric', year: 'numeric' }) =>
  dateAt(day).toLocaleDateString('en-US', { ...options, timeZone: 'UTC' });
export const hourLabel = hour => `${String(hour % 24).padStart(2, '0')}:00`;
export const initials = name => name.split(' ').map(s => s[0]).join('');
export const clamp = (n, min = 0, max = 100) => Math.min(max, Math.max(min, n));
