// Shared state utilities. These mutate the working copy of state that a command
// or tick is operating on; callers always clone first (see engine.js).
import { clamp } from './format.js';
import { random, pick } from './rng.js';

export const clone = state => structuredClone(state);

export function uid(s, prefix) { return `${prefix}-${s.day}-${++s.serial}`; }

export function notice(s, text, error = false) { s.notice = { id: ++s.serial, text, error }; return s; }

export function event(s, title, text, type = 'company', tone = 'neutral') {
  s.events.unshift({ id: uid(s, 'event'), day: s.day, hour: s.hour, title, text, type, tone });
  s.events = s.events.slice(0, 80);
}

export function post(s, author, handle, role, text, color = '#bfd0c3') {
  s.feed.unshift({
    id: uid(s, 'post'), day: s.day, hour: Math.floor(random(s) * 24), author, handle, role, text, color,
    avatar: author.split(' ').map(w => w[0]).join(''), likes: Math.floor(random(s) * 150) + 12,
  });
  s.feed = s.feed.slice(0, 70);
}

export function ledger(s, label, amount, type) {
  s.ledger.unshift({ id: uid(s, 'entry'), day: s.day, label, amount: Math.round(amount), type });
  s.ledger = s.ledger.slice(0, 220);
}

/** Charge cash and record it. Returns a state carrying a notice when unaffordable. */
export function spend(s, amount, label, type = 'Operations') {
  if (!Number.isFinite(amount) || amount < 0) return notice(s, 'Enter a valid positive amount.', true);
  if (s.cash < amount) return notice(s, `Not enough cash. ${label} requires $${Math.round(amount).toLocaleString()}.`, true);
  s.cash -= amount; ledger(s, label, -amount, type); return null;
}

export function addCash(s, amount, label, type) {
  s.cash += amount; ledger(s, label, amount, type);
}

/** Replace the transient notification slot with a blocking decision (§3.2). */
export function ask(s, decision) {
  if (s.pendingEvent) return false;
  s.pendingEvent = { id: uid(s, 'decision'), openedDay: s.day, ...decision };
  return true;
}

export const fill = (template, values) => template.replace(/\{(\w+)\}/g, (_, key) => values[key] ?? `{${key}}`);
export const money = n => `$${Math.round(n).toLocaleString()}`;
export const round2 = n => Math.round(n * 100) / 100;
export const lerp = (a, b, t) => a + (b - a) * t;
export { clamp, random, pick };
