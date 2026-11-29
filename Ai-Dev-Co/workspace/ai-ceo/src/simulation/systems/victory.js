// Victory and failure manager (GDD §17). Multiple winning paths, several ways to
// lose, and a score that describes the story rather than reducing it to one number.
import { DAYS_PER_MONTH } from '../format.js';
import { clamp } from '../format.js';
import { activeProducts, bestModelScore, marketCustomers, marketShare, modifiers, rivalValuation, runway, segmentsLed, victoryProgress } from '../selectors.js';
import { event, money } from '../helpers.js';

export const VICTORY_TARGETS = { financial: 2500000000, marketShare: 40, segments: 3, objectives: 8, automation: 65, reputation: 70, instability: 35 };

export function updateCounters(s) {
  const share = marketShare(s);
  s.counters.lowShareDays = share < 2 && activeProducts(s).length === 0 ? s.counters.lowShareDays + 1 : 0;
  const frontier = Math.max(bestModelScore(s), ...s.rivals.map(r => r.quality));
  s.counters.obsoleteDays = bestModelScore(s) < frontier - 30 && s.day > 240 ? s.counters.obsoleteDays + 1 : 0;
  return s;
}

export function checkFailures(s) {
  if (s.outcome || s.sandbox) return s;
  if (s.cash < 0) return fail(s, 'bankruptcy');
  if (s.confidence <= 5) return fail(s, 'removed');
  if (s.counters.lowShareDays > DAYS_PER_MONTH * 4) return fail(s, 'irrelevance');
  if (s.counters.obsoleteDays > DAYS_PER_MONTH * 6) return fail(s, 'obsolete');
  return s;
}

const FAILURES = {
  bankruptcy: { title: 'The runway ran out.', text: 'Cash went below zero and obligations could not be met. Ambition without a budget is just a press release.' },
  removed: { title: 'The board has made its decision.', text: 'Directors lost confidence and replaced you. Technology alone does not keep a CEO in the chair.' },
  irrelevance: { title: 'Nobody is buying.', text: 'Four months without a live product or meaningful share. The industry moved on, and so did the customers.' },
  obsolete: { title: 'Left behind.', text: 'Your frontier capability fell permanently behind the industry. The research pipeline stalled while everyone else shipped.' },
};

function fail(s, id) {
  const failure = FAILURES[id];
  s.outcome = { won: false, condition: id, title: failure.title, text: failure.text, score: runScore(s) };
  return s;
}

/** Checked monthly; AGI is immediate because winning the race cannot wait for a calendar. */
export function checkVictories(s) {
  if (s.outcome) return s;
  const metrics = { share: marketShare(s), segments: segmentsLed(s).length, customers: marketCustomers(s) };
  const achieved = [];
  if (s.agiRace.winner === 'player') achieved.push('technological');
  if (s.valuation >= VICTORY_TARGETS.financial && s.counters.profitableMonths >= 3 && s.valuation > Math.max(...s.rivals.map(rivalValuation))) achieved.push('financial');
  if (metrics.share >= VICTORY_TARGETS.marketShare && metrics.segments >= VICTORY_TARGETS.segments) achieved.push('market');
  if (s.board.completed >= VICTORY_TARGETS.objectives && s.confidence >= 45) achieved.push('corporate');
  if (s.economy.automation >= VICTORY_TARGETS.automation && s.reputation >= VICTORY_TARGETS.reputation && s.economy.instability <= VICTORY_TARGETS.instability) achieved.push('legacy');
  for (const id of achieved) if (!s.victories.achieved.includes(id)) s.victories.achieved.push(id);
  if (!achieved.length || s.sandbox) return s;
  const primary = achieved[0];
  const names = {
    technological: ['A new kind of intelligence', `${s.name} reached the AGI threshold first. The technological race is won. The consequences are only beginning.`],
    financial: ['The most valuable company in the industry', `${money(s.valuation)} and profitable. You built the business that outlasted the hype cycle.`],
    market: ['Market dominance', `${metrics.share.toFixed(1)}% of the simulated market and leadership in ${metrics.segments} segments. The industry is yours to shape.`],
    corporate: ['The CEO who delivered', `You met ${s.board.completed} board objectives and kept the chair. Boring, durable, effective.`],
    legacy: ['The world changed', `Automation reached ${s.economy.automation.toFixed(0)}% of the economy while employment and trust held. You transformed the world without breaking it.`],
  }[primary];
  s.outcome = { won: true, condition: primary, title: names[0], text: names[1], score: runScore(s), all: s.victories.achieved };
  event(s, 'Victory', names[0], 'agi', 'good');
  return s;
}

export function runScore(s) {
  const progress = victoryProgress(s);
  const achieved = progress.filter(v => v.achieved).length;
  const balance = clamp(s.confidence / 100 * 20 + s.reputation / 100 * 20, 0, 40);
  const scale = clamp(Math.log10(Math.max(10, s.valuation)) * 12, 0, 60);
  const tech = bestModelScore(s) * 0.6;
  const economic = clamp(s.economy.automation * 0.4, 0, 25);
  return Math.round(200 + scale + tech + balance + economic + achieved * 120 + s.board.completed * 25 - s.board.failed * 10);
}
