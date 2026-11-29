// Research manager (GDD §9). Projects consume people, money and reserved compute;
// completion converts into permanent knowledge and occasionally a breakthrough.
import { FIELDS, FIELD_BY_ID, IP_POLICIES, TUNING } from '../content.js';
import { clamp, dateLabel } from '../format.js';
import { chance, random } from '../rng.js';
import { computeUsed, departmentPower, modifiers, perkMods } from '../selectors.js';
import { event, ledger, notice, post, spend, uid } from '../helpers.js';

export function startProject(s, { field, team, budget, compute, policy }) {
  const f = FIELD_BY_ID[field];
  const members = s.employees.filter(e => (team || []).includes(e.id));
  if (!f || !members.length) return notice(s, 'Choose a field and assign at least one researcher.', true);
  if (s.research.some(r => r.field === f.id && r.status === 'active')) return notice(s, `A ${f.name.toLowerCase()} project is already active.`, true);
  const minimum = f.baseCost, maximum = 500000;
  const amount = Number(budget), units = Number(compute);
  if (!Number.isFinite(amount) || amount < minimum || amount > maximum) return notice(s, `Budget must be between ${money(minimum)} and ${money(maximum)}.`, true);
  if (!Number.isFinite(units) || units < 10 || units > 400) return notice(s, 'Compute allocation must be 10–400 units.', true);
  if (computeUsed(s) + units > s.compute) return notice(s, `Not enough free compute. ${Math.max(0, s.compute - computeUsed(s))} units available.`, true);
  if (spend(s, amount, `Research: ${f.name}`, 'Research')) return s;
  s.research.push({
    id: uid(s, 'research'), name: `${f.name} initiative`, field: f.id, team: members.map(e => e.id),
    budget: amount, compute: units, progress: 0, status: 'active', policy: IP_POLICIES.some(p => p.id === policy) ? policy : 'Proprietary',
    started: s.day, estimated: estimateDays(s, amount, units, members.length),
  });
  return notice(s, `${f.name} project started. Roughly ${estimateDays(s, amount, units, members.length)} days at current staffing.`);
}

const money = n => `$${Math.round(n).toLocaleString()}`;

export function estimateDays(s, budget, compute, teamSize) {
  const rate = Math.max(0.4, (0.8 + teamSize * 0.5) * Math.min(1.4, compute / 45) * Math.min(1.5, 0.6 + budget / 90000));
  return Math.max(4, Math.round(100 / rate));
}

export function cancelProject(s, id) {
  const r = s.research.find(x => x.id === id && x.status === 'active');
  if (!r) return notice(s, 'That project is not running.', true);
  r.status = 'cancelled'; r.compute = 0;
  event(s, `${r.name} stopped`, 'Compute released. Money already spent is gone; the learning is not entirely.', 'research', 'bad');
  return notice(s, 'Project stopped and compute released.');
}

export function tickResearch(s) {
  const m = modifiers(s);
  for (const r of s.research.filter(x => x.status === 'active')) {
    const team = s.employees.filter(e => r.team.includes(e.id));
    if (!team.length) continue;
    const contributions = team.map(e => clamp((e.skill || 60) * (0.6 + (e.morale || 60) / 250) * (1 + (e.experience || 0) / 450), 0, 150) / 100);
    const average = contributions.reduce((a, b) => a + b, 0) / contributions.length;
    // More researchers help, but a nine-person team is not nine times a solo researcher.
    const sizeFactor = Math.sqrt(team.length) / 1.9;
    const computeFactor = Math.min(1.35, r.compute / 50);
    const budgetFactor = Math.min(1.45, 0.72 + r.budget / 120000);
    r.progress += (0.55 + average * (0.75 + sizeFactor)) * computeFactor * budgetFactor * m.researchSpeed;
    if (r.progress >= 100) complete(s, r, average * 100);
  }
  return s;
}

function complete(s, r, skill) {
  r.progress = 100; r.status = 'complete'; r.compute = 0; r.completed = s.day;
  const f = FIELD_BY_ID[r.field];
  const breakthrough = chance(s, 0.14 + Math.min(0.22, departmentPower(s, 'Research') * 0.16));
  const gain = Math.round(10 + skill * 0.28 + (breakthrough ? 14 : 0));
  s.knowledge[r.field] = Math.min(100, (s.knowledge[r.field] || 0) + gain);
  s.milestones.researched = true; s.stats.researchDone += 1;
  if (breakthrough) s.stats.breakthroughs += 1;
  const policy = IP_POLICIES.find(p => p.id === r.policy) || IP_POLICIES[0];
  s.reputation = clamp(s.reputation + policy.reputation, 0, 100);
  if (policy.rivalGain) s.rivals.forEach(x => { x.quality = Math.min(98, x.quality + policy.rivalGain); });
  if (policy.cash) { s.cash += policy.cash; ledger(s, `${r.name} licensing`, policy.cash, 'Licensing'); }
  event(s, breakthrough ? 'A genuine breakthrough.' : 'Research, meet results.',
    `${r.name} completed. ${f.name} knowledge +${gain}${breakthrough ? ' — your team found something nobody expected.' : ''}. IP policy: ${policy.id}.`,
    'research', breakthrough ? 'good' : 'neutral');
  const speaker = s.employees.find(e => r.team.includes(e.id)) || s.employees[0];
  if (speaker) post(s, speaker.name, `@${speaker.name.split(' ')[0].toLowerCase()}research`, 'Researcher',
    breakthrough ? 'Sometimes the experiment beats the hypothesis. Our new findings are in the lab notebook tomorrow.' : `${f.name} progress is real. Small steps, stacked.`, speaker.color);
}
