// Board manager (GDD §4.2). Directors are individual agents with priorities, and
// objectives are tracked contracts — not a single confidence slider.
import { BOARD_OBJECTIVES, DIRECTOR_PROFILES, TUNING } from '../content.js';
import { DAYS_PER_QUARTER, clamp, dateLabel, fmt } from '../format.js';
import { pick, random, weighted } from '../rng.js';
import { boardMetrics, departmentPower, modifiers, runway } from '../selectors.js';
import { ask, event, ledger, money, notice, uid } from '../helpers.js';

export function initBoard() {
  return {
    directors: DIRECTOR_PROFILES.map((d, i) => ({ ...structuredClone(d), confidence: clamp(64 + i * 3, 40, 90), stance: 'supportive', history: [] })),
    objectives: [], completed: 0, failed: 0, meetings: 0, lastMeeting: 0, warning: false, votesLost: 0,
  };
}

const OBJECTIVE_METRICS = ['runway90', 'launch', 'research', 'profitable', 'cash2m', 'share15', 'flagship', 'revenue30', 'capability70', 'customers50k', 'debt0', 'train10'];

/** Each director judges the company by the one thing they care about. */
export function directorConfidence(director, state) {
  const s = state; const m = boardMetrics(s);
  const score = {
    financial: clamp(38 + m.profit / 45000 + Math.log10(Math.max(10, s.valuation)) * 6 - Math.max(0, -m.runway / 40), 0, 100),
    technology: clamp(18 + m.capability * 1.15 + s.stats.researchDone * 4 + s.stats.breakthroughs * 5, 0, 100),
    strategic: clamp(22 + m.share * 2.6 + s.products.filter(p => p.status === 'live').length * 6, 0, 100),
    conservative: clamp(20 + Math.min(60, m.runway / 3) - s.debt / 200000 + (m.profit > 0 ? 18 : 0), 0, 100),
    aggressive: clamp(30 + m.growth * 2.2 + m.customers / 6000, 0, 100),
  }[director.id] ?? 50;
  const trend = director.history.length > 3 ? (director.history.slice(-3).reduce((a, b) => a + b, 0) / 3 - director.history[0]) : 0;
  const expectations = Math.min(22, (s.board?.meetings || 0) * 2.4);
  return Math.round(clamp(score + trend * 0.4 + (s.reputation - 60) / 12 - expectations, 0, 100));
}

/** Board expectations ratchet upward as the company ages — easy wins expire. */
export function stretch(objective, meetings) {
  if (objective.direction === 'below' || ['products', 'researchDone', 'models'].includes(objective.metric)) return objective;
  const scale = objective.metric === 'runway' ? 1 : 1 + meetings * 0.3;
  const target = objective.metric === 'cash' || objective.metric === 'valuation' || objective.metric === 'customers'
    ? Math.round(objective.target * scale)
    : Math.round(clamp(objective.target * scale, 0, objective.metric === 'share' ? 70 : 100));
  return { ...objective, target, detail: objective.detail.replace(/\d[\d,.]*/, String(target >= 1000 ? Math.round(target).toLocaleString() : target)) };
}

export function tickBoard(s) {
  const m = modifiers(s);
  let weightedTotal = 0, weightSum = 0;
  for (const director of s.board.directors) {
    director.confidence = directorConfidence(director, s);
    director.stance = director.confidence >= 70 ? 'supportive' : director.confidence >= 45 ? 'watching' : director.confidence >= 28 ? 'impatient' : 'hostile';
    director.history.push(director.confidence);
    director.history = director.history.slice(-90);
    weightedTotal += director.confidence * director.weight; weightSum += director.weight;
  }
  const boardScore = weightedTotal / (weightSum || 1);
  // Player-set confidence converges towards the directors' real opinion.
  s.confidence = clamp(s.confidence + (boardScore - s.confidence) * 0.08 + (departmentPower(s, 'Finance') - 0.5) * 0.05, 0, 100);
  return s;
}

/** Quarterly review: agenda, objective results, new commitments, or a removal vote. */
export function quarterlyReview(s) {
  s.board.meetings += 1; s.board.lastMeeting = s.day;
  const metrics = boardMetrics(s);
  const results = [];
  for (const objective of s.board.objectives) {
    const value = metrics[objective.metric];
    const met = objective.direction === 'below' ? value <= objective.target : value >= objective.target;
    objective.status = met ? 'met' : 'missed'; objective.resultDay = s.day;
    s.confidence = clamp(s.confidence + (met ? objective.reward : -objective.penalty), 0, 100);
    if (met) s.board.completed += 1; else s.board.failed += 1;
    results.push({ label: objective.label, met, detail: `${objective.detail} You delivered ${formatMetric(objective.metric, value)}.` });
    s.board.objectives = s.board.objectives.filter(o => o.id !== objective.id);
  }

  // One fresh commitment per quarter, sized so it is not already satisfied.
  const stage = s.board.meetings;
  const available = BOARD_OBJECTIVES.filter(o => o.quarter <= stage + 2 && !s.board.objectives.some(x => x.baseId === o.id));
  const open2 = available.filter(o => {
    const value = metrics[o.metric] ?? 0;
    return o.direction === 'below' ? value > o.target : value < stretch(o, stage).target;
  });
  const pool = (open2.length ? open2 : available).sort((a, b) => b.quarter - a.quarter).slice(0, 6);
  const chosen = [];
  if (pool.length) {
    const option = pick(s, pool);
    const scaled = stretch(option, stage);
    chosen.push({ id: uid(s, 'objective'), baseId: option.id, ...scaled, assigned: s.day, due: s.day + DAYS_PER_QUARTER });
  }
  s.board.objectives.push(...chosen);

  if (s.confidence < TUNING.warnConfidence) s.board.warning = true;
  if (s.confidence > 45) s.board.warning = false;

  const agenda = [
    `Cash ${fmt(s.cash)} · runway ${runway(s) === Infinity ? 'profitable' : runway(s) + ' days'}`,
    `Monthly revenue ${fmt(metrics.profit > 0 ? s.monthly.revenue : s.monthly.revenue)} · net ${fmt(metrics.profit)}`,
    `Market share ${metrics.share.toFixed(1)}% · best model ${metrics.capability}/100`,
    `Automation across the economy ${s.economy.automation.toFixed(1)}%`,
  ];

  if (s.confidence <= TUNING.removalConfidence) return removalVote(s, agenda, results);

  const options = [
    { id: 'deliver', label: 'Report the numbers honestly', detail: 'Confidence +4 if results are mixed, +8 if everything landed. Rivals learn nothing.', effect: 'deliver', reputation: s.board.failed === 0 ? 3 : 0 },
    { id: 'vision', label: 'Sell the frontier story', detail: 'Technology and aggressive directors +6. Conservative directors −5.', effect: 'vision' },
    { id: 'discipline', label: 'Promise cost discipline', detail: 'Marketing cut to $4K/month. Conservative and financial directors +8, aggressive −6.', effect: 'discipline' },
    { id: 'expand', label: 'Ask for room to expand', detail: 'Needs cash above $1M. Strategic director +10; miss and confidence −6.', effect: 'expand' },
  ];

  return ask(s, {
    type: 'board', title: `Quarter ${s.board.meetings} · Board review`,
    text: `${s.board.directors.filter(d => d.stance === 'hostile').length} of ${s.board.directors.length} directors are hostile. Confidence stands at ${Math.round(s.confidence)}%.${s.board.warning ? ' A formal warning has been recorded.' : ''}`,
    agenda, results, options,
    directors: s.board.directors.map(d => ({ name: d.name, profile: d.profile, confidence: d.confidence, stance: d.stance })),
    objectives: chosen.map(o => ({ label: o.label, detail: o.detail, due: dateLabel(o.due), metric: o.metric, target: o.target })),
  }) ? s : s;
}

function removalVote(s, agenda, results) {
  const supportive = s.board.directors.filter(d => d.confidence >= 50).length;
  return ask(s, {
    type: 'removal', title: 'Vote of no confidence',
    text: `The board has scheduled a removal vote. ${supportive} of ${s.board.directors.length} directors still back you. Your results this quarter decide the rest.`,
    agenda, results,
    options: [
      { id: 'fight', label: 'Fight the vote', detail: `Requires board confidence above 20% and ${Math.round(s.ownership)}% founder ownership. Success restores trust; failure removes you.`, effect: 'fightVote' },
      { id: 'concede', label: 'Offer a turnaround plan', detail: 'Cut marketing 40%, freeze hiring, give up $80K of personal runway. Buys two quarters.', effect: 'turnaround' },
      { id: 'resign', label: 'Resign with dignity', detail: 'End the run on your own terms and keep the legacy numbers.', effect: 'resign' },
    ],
  }) ? s : s;
}

export function formatMetric(metric, value) {
  if (['cash', 'profit', 'valuation', 'debt'].includes(metric)) return fmt(value, 2);
  if (['share', 'revenueGrowth', 'growth', 'automation'].includes(metric)) return `${value.toFixed(1)}%`;
  if (metric === 'runway') return value >= 9999 ? 'profitable' : `${Math.round(value)} days`;
  if (metric === 'customers') return Math.round(value).toLocaleString();
  return String(Math.round(value));
}

export const objectiveProgress = (s, objective) => {
  const metrics = boardMetrics(s);
  const value = metrics[objective.metric] ?? 0;
  if (objective.direction === 'below') return clamp(objective.target <= 0 ? (value <= 0 ? 100 : 0) : (1 - value / (objective.target * 2)) * 100, 0, 100);
  return clamp(value / objective.target * 100, 0, 100);
};
