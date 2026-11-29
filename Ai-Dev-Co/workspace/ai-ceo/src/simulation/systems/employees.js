// Employee manager: individuals as simulated entities with attributes, needs and
// a mind of their own (GDD §7). Productivity, retention and structure interact.
import { DEPARTMENTS, TUNING } from '../content.js';
import { clamp } from '../format.js';
import { chance, random, pick } from '../rng.js';
import { generateCandidate } from '../schema.js';
import { departmentHead, effectiveness, marketRate, modifiers, officeSlots, orgCapacity, payFairness, runway } from '../selectors.js';
import { event, money, notice, post, uid } from '../helpers.js';

const moraleTarget = (s, e) => {
  const m = modifiers(s);
  const fair = payFairness(e);
  const crowds = s.employees.length > officeSlots(s) ? -9 : 0;
  const structure = s.employees.length > orgCapacity(s) ? -6 : 3;
  const leadership = e.head ? 4 : departmentHead(s, e.department) ? 2 : -3;
  const company = clamp((s.confidence - 55) / 8, -5, 5) + (runway(s) === Infinity ? 4 : runway(s) > 180 ? 2 : runway(s) < 60 ? -7 : 0);
  return clamp(46 + fair * 24 + (m.retention - 1) * 22 + leadership + company + structure + crowds, 5, 100);
};

/** Daily drift of mood and seniority; the slow leak that becomes a resignation. */
export function tickEmployees(s) {
  const m = modifiers(s);
  for (const e of s.employees) {
    e.morale = clamp(e.morale + (moraleTarget(s, e) - e.morale) * 0.018, 3, 100);
    e.experience = Math.min(99, (e.experience || 0) + 0.015 + (s.trainingBudget > 0 ? 0.01 : 0));
    e.tenure = (e.tenure || 0) + 1;
  }
  // Resignation risk: badly paid, unhappy, ambitious people leave quietly.
  for (const e of [...s.employees]) {
    if (s.employees.length <= 1) break;
    const unhappy = e.morale < 36 ? (36 - e.morale) / 1800 : 0;
    const underpaid = payFairness(e) < 0.78 ? (0.78 - payFairness(e)) / 900 : 0;
    const ambitious = (e.ambition || 50) > 70 ? 0.0004 : 0;
    if (chance(s, (unhappy + underpaid + ambitious) / m.retention)) resign(s, e, 'quietly resigned');
  }
  return s;
}

export function resign(s, e, reason) {
  const wasHead = !!e.head;
  s.employees = s.employees.filter(x => x.id !== e.id);
  s.research.forEach(r => { r.team = r.team.filter(id => id !== e.id); });
  const department = e.department;
  if (wasHead && !departmentHead(s, department)) {
    const successor = s.employees.filter(x => x.department === department).sort((a, b) => b.leadership - a.leadership)[0];
    if (successor) { successor.head = true; event(s, `${successor.name} steps up`, `They now lead ${department} informally. Appoint them properly when you can.`, 'people', 'good'); }
  }
  s.employees.forEach(x => { if (x.department === department) x.morale = clamp(x.morale - 5, 3, 100); });
  s.candidates.push({ ...structuredClone(e), id: uid(s, 'candidate'), salary: Math.round(e.salary * 1.1 / 100) * 100, fee: Math.round(e.salary * 0.4), description: `Left ${s.name} and is immediately available.` });
  event(s, `${e.name} has left`, `${reason.charAt(0).toUpperCase()}${reason.slice(1)} after ${Math.round((e.tenure || 0) / 30)} months. ${department} is short handed.`, 'people', 'bad');
  post(s, e.name, `@${e.name.split(' ')[0].toLowerCase()}writes`, 'Former employee', `After ${Math.max(1, Math.round((e.tenure || 0) / 30))} months I have moved on. Grateful for the work. Onward.`, e.color);
  return s;
}

/** Monthly training budget converts into skill growth and a morale nudge. */
export function monthlyTraining(s) {
  const budget = s.trainingBudget || 0;
  if (budget <= 0) return s;
  const per = budget / Math.max(1, s.employees.length);
  const room = s.office.rooms.training > 0 ? 2 : 1;
  for (const e of s.employees) {
    if (per < 400) continue;
    const gain = clamp(per / 1400, 0, 6) * room * (0.6 + (e.intelligence || 70) / 150);
    e.skill = clamp((e.skill || 60) + gain, 1, 99);
    e.creativity = clamp((e.creativity || 60) + gain / 3, 1, 99);
    e.morale = clamp(e.morale + 1.5, 3, 100);
    e.training = (e.training || 0) + gain;
  }
  event(s, 'Training budget spent', `${money(budget)} of development budget lifted your team's capability this month.`, 'people', 'good');
  return s;
}

/** The market stays interesting: the candidate pool refreshes on a schedule. */
export function refreshCandidates(s) {
  if (s.day % 14 !== 0) return s;
  while (s.candidates.length < 6) s.candidates.push(generateCandidate(s, pick(s, DEPARTMENTS)));
  s.candidates = s.candidates.slice(0, 14);
  return s;
}

/** Who can be poached, and what it would cost to keep them (§7.1 ambitions). */
export function poachTarget(s) {
  const m = modifiers(s);
  const candidates = s.employees.filter(e => (e.skill || 0) >= 74 && !e.head).sort((a, b) => b.skill - a.skill);
  if (!candidates.length) return null;
  const target = candidates[Math.min(candidates.length - 1, Math.floor(random(s) * Math.min(3, candidates.length)))];
  const offer = Math.round(target.salary * (1.3 + random(s) * 0.25) / 100) * 100;
  return { employee: target, offer, counter: Math.round(offer * (0.92 - m.power.People * 0.1) / 100) * 100 };
}

export const severance = e => Math.round(e.salary * (TUNING.severanceMonths || 0.5));
export const workloadLabel = s => s.employees.length > orgCapacity(s) ? 'Under-managed' : s.employees.length > orgCapacity(s) * 0.8 ? 'Stretching' : 'Healthy';
