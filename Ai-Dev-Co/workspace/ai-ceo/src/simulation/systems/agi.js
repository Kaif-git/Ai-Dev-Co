// AGI race manager (GDD §16). The player threshold is a conjunction of demanding
// capability requirements plus independent evaluation — never one progress bar.
import { AGI_REQUIREMENTS, TUNING } from '../content.js';
import { clamp } from '../format.js';
import { noise, random } from '../rng.js';
import { agiCapabilities, agiCandidates, bestModel, modifiers, raceStandings } from '../selectors.js';
import { event, money, notice, post, spend, uid } from '../helpers.js';

export function tickRace(s) {
  const candidate = agiCandidates(s)[0];
  const model = candidate?.model || null;
  const capabilityMet = !!candidate?.all;
  const evaluated = (model?.evaluations || 0) >= 2 && model?.status === 'released';
  s.agiRace.requirementsMet = capabilityMet;
  s.agiRace.evaluated = evaluated;
  s.agiRace.candidate = model?.id || null;
  if (capabilityMet && evaluated && !s.agiRace.winner && !s.agiRace.rivalWon) {
    s.agiRace.winner = 'player';
    s.agiRace.declaredDay = s.day;
    s.milestones.agi = true;
    s.reputation = clamp(s.reputation + 12, 0, 100);
    event(s, 'A new kind of intelligence', `${model.name} meets every AGI requirement in the evaluation protocol, with independent evaluations to back it. ${s.name} won the technological race.`, 'agi', 'good');
    post(s, s.name, '@company', 'AI company', `${model.name} meets the AGI criteria we published: reasoning, transfer, planning, autonomy, memory, science, generalisation and reliability — independently evaluated.`, '#c6dda9');
  }
  return s;
}

/** Competitive intelligence: pay to narrow the uncertainty on a rival's hidden programme. */
export function gatherIntel(s, rivalId) {
  const rival = s.rivals.find(r => r.id === rivalId);
  if (!rival) return notice(s, 'No such company.', true);
  if (spend(s, 20000, `Competitive intelligence: ${rival.name}`, 'Research')) return s;
  rival.intel = Math.min(3, (rival.intel || 0) + 1);
  rival.agiSeen = Math.round(clamp(rival.agi + noise(s, 3), 0, 100));
  return notice(s, `${rival.name}: estimated frontier progress ${rival.agiSeen}% ±${Math.max(4, Math.round(26 - rival.intel * 8))}.`);
}

/** How capable the internal assistant is, based on your own best model (§15). */
export function assistantCapability(s) {
  const model = bestModel(s);
  const score = model ? Math.round((model.capabilities.reasoning + model.capabilities.reliability + model.capabilities.planning) / 3) : 0;
  const tier = score >= 80 ? 'senior' : score >= 60 ? 'capable' : score >= 40 ? 'useful' : 'unreliable';
  const errorChance = clamp((70 - score) / 130, 0.02, 0.4);
  return { model: model?.name || 'none', score, tier, errorChance };
}

export const agiSummary = s => {
  const caps = agiCapabilities(s);
  return {
    ready: caps.every(c => c.met),
    evaluated: (bestModel(s)?.evaluations || 0) >= 2,
    missing: caps.filter(c => !c.met).map(c => ({ label: c.label, value: c.value, threshold: c.threshold, gap: c.threshold - c.value })),
    standings: raceStandings(s),
    leader: raceStandings(s)[0],
  };
};
