// Model manager (GDD §10). Training converts permanent knowledge into capability.
// It is expensive, it can disappoint, and rushed models come back later as incidents.
import { KNOWLEDGE_FOR, MODEL_CAPABILITIES, RELEASE_CHANNELS, SPECIALIZATION_BY_ID, TUNING } from '../content.js';
import { clamp } from '../format.js';
import { chance, noise, random } from '../rng.js';
import { bestModelScore, departmentPower, modelScore, modifiers, perkMods } from '../selectors.js';
import { event, notice, post, spend, uid } from '../helpers.js';

export const knowledgeForCapability = (s, key) => {
  const keys = KNOWLEDGE_FOR[key] || [key];
  return keys.reduce((a, k) => a + (s.knowledge[k] || 0), 0) / keys.length;
};

export function startTraining(s, { name, budget, compute, specialization }) {
  const label = String(name || '').trim().slice(0, 40);
  const spec = SPECIALIZATION_BY_ID[specialization] || SPECIALIZATION_BY_ID.general;
  const amount = Number(budget), units = Number(compute);
  if (!label) return notice(s, 'Give the model a name.', true);
  if (!Number.isFinite(amount) || amount < 30000 || amount > 3000000) return notice(s, 'Training budget must be between $30K and $3M.', true);
  if (!Number.isFinite(units) || units < 20 || units > 600) return notice(s, 'Compute allocation must be 20–600 units.', true);
  if (!s.employees.some(e => e.department === 'Engineering')) return notice(s, 'Assign at least one engineer before training.', true);
  const used = s.research.filter(r => r.status === 'active').reduce((a, r) => a + r.compute, 0)
    + s.models.filter(m => m.status === 'training').reduce((a, m) => a + m.compute, 0);
  if (used + units > s.compute) return notice(s, `Not enough free compute. ${Math.max(0, s.compute - used)} units available.`, true);
  if (spend(s, amount, `Training: ${label}`, 'Training')) return s;
  const duration = Math.max(6, Math.round(24 - amount / 120000 * 8 - units / 90));
  s.models.push({
    id: uid(s, 'model'), name: label, specialization: spec.id, specializationName: spec.name, status: 'training',
    released: false, channel: null, progress: 0, budget: amount, compute: units, duration, started: s.day,
    capabilities: Object.fromEntries(MODEL_CAPABILITIES.map(k => [k, 0])), evaluations: 0, risk: 0, evalScore: null,
  });
  return notice(s, `${label} training started. Estimated ${duration} days, ${units} units reserved.`);
}

export function tickModels(s) {
  const m = modifiers(s);
  const engineers = s.employees.filter(e => ['Engineering', 'Research'].includes(e.department));
  if (!engineers.length) return s;
  for (const model of s.models.filter(x => x.status === 'training')) {
    model.progress += (100 / model.duration) * (0.55 + departmentPower(s, 'Engineering') * 0.9) * Math.min(1.35, model.compute / 60) * m.trainingSpeed;
    if (model.progress >= 100) finish(s, model);
  }
  return s;
}

function finish(s, model) {
  model.progress = 100; model.status = 'ready'; model.compute = 0;
  const spec = SPECIALIZATION_BY_ID[model.specialization] || SPECIALIZATION_BY_ID.general;
  const knowledge = Object.values(s.knowledge).reduce((a, b) => a + (b || 0), 0);
  const engPower = departmentPower(s, 'Engineering');
  const researchPower = departmentPower(s, 'Research');
  const thin = model.compute < 40 || model.budget < 60000;
  const stability = clamp(0.72 + knowledge / 2100 + engPower * 0.16 + researchPower * 0.06 + model.budget / 1800000 - (thin ? 0.14 : 0), 0.45, 1.05);
  // Training does not guarantee success (§10.2). A bad run still yields a usable model.
  const stumble = chance(s, thin ? 0.22 : 0.07);
  const perk = perkMods(s);
  for (const key of MODEL_CAPABILITIES) {
    const base = knowledgeForCapability(s, key);
    const focused = spec.focus.includes(key);
    const value = 6 + base * 0.82 * stability + (focused ? spec.boost : spec.focus.length ? -4 : 2)
      + Math.min(5, model.budget / 120000) + noise(s, 5) + (stumble ? -8 : 0) + perk.capability
      + (key === 'robotics' && s.startups.some(x => x.acquired && x.categoryId === 'robotics') ? 12 : 0);
    model.capabilities[key] = Math.round(clamp(value, 2, 98));
  }
  model.risk = Math.round(clamp(58 - model.capabilities.reliability - model.evaluations * 6, 4, 70));
  s.milestones.trained = true;
  event(s, `${model.name} finished training`,
    stumble ? `Rough run — the numbers came in below what the research suggested. Overall ${modelScore(model)}/100.`
      : `Overall capability ${modelScore(model)}/100. Evaluate before you decide how to release it.`,
    'model', stumble ? 'bad' : 'good');
  if (modelScore(model) > bestModelScore(s) && s.day > 30) post(s, s.name, '@company', 'AI company', `${model.name} is trained. Internal score ${modelScore(model)}/100. Public numbers after evaluation.`, '#c6dda9');
  return model;
}

export function evaluate(s, id) {
  const model = s.models.find(m => m.id === id);
  if (!model || model.status === 'training') return notice(s, 'That model cannot be evaluated yet.', true);
  const cost = 2500 + (model.evaluations || 0) * 1500;
  if (spend(s, cost, `Independent evaluation: ${model.name}`, 'Research')) return s;
  model.evaluations = (model.evaluations || 0) + 1;
  model.capabilities.reliability = Math.round(clamp(model.capabilities.reliability + 2 + random(s) * 3, 2, 98));
  model.risk = Math.round(clamp(58 - model.capabilities.reliability - model.evaluations * 6, 4, 70));
  model.evalScore = modelScore(model);
  s.reputation = clamp(s.reputation + 1, 0, 100);
  return notice(s, `Evaluation ${model.evaluations} complete. Reliability ${model.capabilities.reliability}, release risk ${model.risk}.`);
}

export function releaseModel(s, id, channel) {
  const model = s.models.find(m => m.id === id && ['ready', 'released'].includes(m.status));
  if (!model) return notice(s, 'Only completed models can be released.', true);
  const choice = RELEASE_CHANNELS.find(c => c.id === channel) || RELEASE_CHANNELS[0];
  const score = modelScore(model);
  const expectation = industryExpectation(s);
  const delta = score >= expectation ? choice.reputation + (score - expectation) / 8 : -(choice.reputation + 2) * 2;
  model.status = 'released'; model.released = true; model.channel = choice.id; model.releasedDay = s.day;
  s.stats.releases += 1;
  s.reputation = clamp(s.reputation + delta, 0, 100);
  if (choice.rivalLearn) s.rivals.forEach(r => { r.quality = Math.min(98, r.quality + choice.rivalLearn * (score / 60)); });
  event(s, `${model.name}: ${choice.name.toLowerCase()}`,
    `Capability ${score}/100 against an industry expectation of ${expectation}. Reputation ${delta >= 0 ? '+' : ''}${Math.round(delta)}. ${model.risk > 25 ? 'Reliability is thin — incidents are more likely.' : 'Well behaved, as far as we can tell.'}`,
    'model', delta >= 0 ? 'good' : 'bad');
  post(s, s.name, '@company', 'AI company', `${model.name} — ${choice.name.toLowerCase()}. ${score >= expectation ? 'Worth your time.' : 'Early days. We will keep improving it.'}`, '#c6dda9');
  return notice(s, `${model.name} released as ${choice.name.toLowerCase()}.`);
}

/** What the market expects from a frontier release right now. */
export const industryExpectation = s => Math.round(clamp(30 + s.day * 0.05 + s.rivals.reduce((a, r) => Math.max(a, r.quality), 0) * 0.35, 20, 92));
