// Competent-strategy autoplay: proves a good player can win, and surfaces balance
// problems the passive harness cannot. Usage: node scripts/autoplay.js [days] [scenario]
import { createGame, applyAction, advanceDay, dailyCosts, dailyRevenue, marketCustomers, marketShare, runway, bestModelScore, agiProgress, officeSlots, victoryProgress, boardMetrics, computeUsed, modelScore, departmentPower, subsidised } from '../src/simulation/engine.js';
import { AGI_REQUIREMENTS, FIELDS, PRODUCT_TYPES, PRICING_MODELS } from '../src/simulation/content.js';

const days = Number(process.argv[2] || 1080);
const scenario = process.argv[3] || 'bootstrapped';
const verbose = process.argv.includes('--verbose');
let s = createGame('Atlas Intelligence', scenario);
const act = (type, payload = {}) => { s = applyAction(s, { type, payload }); if (s.notice?.error && verbose) console.log('  skipped:', s.notice.text); return s.notice && !s.notice.error; };

const step = n => {
  for (let i = 0; i < n; i++) {
    s = advanceDay(s);
    if (s.outcome) return;
    if (s.pendingEvent) decide();
  }
};
const decide = () => {
  const o = s.pendingEvent.options;
  const pickBy = id => o.find(x => x.id === id) || o[0];
  if (s.pendingEvent.type === 'board') return act('RESOLVE_EVENT', { id: (runway(s) < 90 ? pickBy('discipline') : pickBy('deliver')).id });
  if (s.pendingEvent.type === 'removal') return act('RESOLVE_EVENT', { id: pickBy('fight').id });
  if (s.pendingEvent.type === 'people') return act('RESOLVE_EVENT', { id: pickBy('counter').id });
  if (s.pendingEvent.type === 'economy') return act('RESOLVE_EVENT', { id: pickBy('reskilling') ? (s.economy.unemployment > 14 ? pickBy('reskilling').id : pickBy('defend')?.id || o[0].id) : o[0].id });
  if (s.pendingEvent.type === 'market') return act('RESOLVE_EVENT', { id: pickBy('hold').id });
  if (s.pendingEvent.type === 'regulation') return act('RESOLVE_EVENT', { id: pickBy('comply').id });
  return act('RESOLVE_EVENT', { id: o[0].id });
};

const priorities = ['reasoning', 'agents', 'science', 'memory', 'safety', 'coding', 'math', 'multimodal', 'efficiency', 'robotics'];
const missingFields = () => AGI_REQUIREMENTS.filter(r => (s.models.length ? Math.max(...s.models.map(m => m.capabilities[r.key] || 0)) : 0) < r.threshold)
  .flatMap(r => FIELDS.filter(f => r.key === f.capability || (r.key === 'autonomy' && f.id === 'agents') || (r.key === 'reliability' && f.id === 'safety')).map(f => f.id))
  .filter((v, i, a) => a.indexOf(v) === i);

function manage() {
  const payroll = s.employees.reduce((a, e) => a + e.salary, 0);
  const free = officeSlots(s) - s.employees.length;
  // Staff up until the office is full, favouring the fields the frontier needs.
  if (free > 0 && s.cash > payroll * 6) {
    const wanted = s.candidates.filter(c => ['Research', 'Engineering', 'Product', 'Sales', 'Marketing'].includes(c.department)).sort((a, b) => b.skill - a.skill)[0];
    if (wanted) act('HIRE', { id: wanted.id });
  }
  // Appoint department heads when leadership is clearly better than the incumbent.
  for (const department of ['Research', 'Engineering', 'Product', 'Sales', 'Marketing']) {
    const team = s.employees.filter(e => e.department === department);
    if (team.length >= 3 && !team.some(e => e.head)) act('APPOINT_HEAD', { id: [...team].sort((a, b) => b.leadership - a.leadership)[0].id });
  }
  // Keep three research projects running, aimed at the AGI gaps first.
  const wanted = missingFields().filter(f => !s.research.some(r => r.field === f && r.status === 'active'));
  while (s.research.filter(r => r.status === 'active').length < 3 && wanted.length && s.cash > 260000) {
    const field = wanted.shift();
    const def = FIELDS.find(f => f.id === field);
    const team = s.employees.filter(e => e.department === 'Research').map(e => e.id);
    act('RESEARCH', { field, team, budget: Math.min(def.baseCost * 1.6, 90000), compute: 60, policy: 'Proprietary' });
  }
  // Buy capacity so training never starves.
  if (computeUsed(s) > s.compute * 0.7 && s.cash > 400000) act('COMPUTE', { buy: true, units: 80 });
  // Train a better model whenever knowledge moved on.
  const lastTrained = s.models[s.models.length - 1];
  if (!s.models.some(m => m.status === 'training') && s.cash > 420000 && (!lastTrained || Object.values(s.knowledge).reduce((a, b) => a + b, 0) > (lastTrained.knowledgeSnapshot || 0))) {
    const spec = s.day > 600 ? 'reasoning' : 'general';
    if (act('TRAIN', { name: `Atlas ${(s.models.length).toFixed(0)}.0`, budget: Math.min(600000, Math.max(120000, s.cash * 0.35)), compute: 160, specialization: spec })) {
      s.models[s.models.length - 1].knowledgeSnapshot = Object.values(s.knowledge).reduce((a, b) => a + b, 0);
    }
  }
  // Evaluate and release strong models; build a product per segment.
  for (const m of s.models.filter(x => x.status === 'ready')) {
    while ((m.evaluations || 0) < 2) { if (!act('EVALUATE', { id: m.id })) break; }
    act('RELEASE_MODEL', { id: m.id, channel: modelScore(m) > 55 ? 'public' : 'beta' });
  }
  const best = [...s.models].filter(m => m.status !== 'training').sort((a, b) => modelScore(b) - modelScore(a))[0];
  if (best) {
    for (const type of PRODUCT_TYPES) {
      const exists = s.products.some(p => p.type === type.id && ['building', 'ready', 'live'].includes(p.status));
      if (exists || s.cash < type.buildCost * 3) continue;
      const pricing = type.segment === 'enterprise' ? 'enterprise' : type.segment === 'consumer' ? 'subscription' : type.pricing;
      const model = PRICING_MODELS.find(pm => pm.id === pricing)?.requires && departmentPower(s, 'Sales') < 0.25 ? 'subscription' : pricing;
      act('PRODUCT', { name: `${s.name.split(' ')[0]} ${type.name}`, type: type.id, model: best.id, price: type.basePrice, pricing: model });
      break;
    }
  }
  for (const p of s.products.filter(x => x.status === 'ready')) act('LAUNCH', { id: p.id });
  for (const p of s.products.filter(x => x.status === 'live')) {
    if (p.quality < 45 && best && modelScore(best) > p.quality + 12) act('REFRESH_PRODUCT', { id: p.id, model: best.id });
    if (s.cash > 900000 && p.customers > 4000 && s.day % 60 === 0) act('CAMPAIGN', { id: p.id, amount: 120000 });
  }
  // Finance: capital when thin, debt when cheap, IPO when big.
  if (runway(s) < 120) {
    if (!act('FUNDRAISE', { round: s.valuation > 180000000 ? 'c' : s.valuation > 40000000 ? 'b' : s.valuation > 6000000 ? 'a' : 'seed' }) && s.debt < 400000) act('BORROW', { facility: 'vcdebt', amount: 250000 });
  }
  if (!s.market.listed && s.valuation > 22000000 && s.confidence > 55) act('IPO');
  if (s.debt > 400000 && runway(s) > 240) act('REPAY', { amount: 200000 });
  act('MARKETING', { amount: Math.min(80000, Math.max(6000, dailyRevenue(s) * 12)) });
  act('TRAINING_BUDGET', { amount: s.cash > 800000 ? 30000 : 0 });
  if (s.office.rooms.desk < 8 && s.cash > 500000) act('OFFICE_BUILD', { kind: 'desk' });
  if (s.office.rooms.lab < 3 && s.cash > 900000) act('OFFICE_BUILD', { kind: 'lab' });
  if (s.office.rooms.server < 4 && s.cash > 700000) act('OFFICE_BUILD', { kind: 'server' });
}

console.log(`autoplay · ${days} days · scenario ${scenario}`);
for (let block = 0; block < days / 3; block++) { manage(); step(3); if (s.outcome) break; }

const m = boardMetrics(s);
console.log(`\noutcome      : ${s.outcome ? (s.outcome.won ? 'WON · ' + s.outcome.condition + ' · ' + s.outcome.title : 'LOST · ' + s.outcome.title) : 'running'}${s.outcome ? ' · score ' + s.outcome.score : ''}`);
console.log(`day          : ${s.day} (${Math.round(s.day / 30)} months)`);
console.log(`cash         : ${Math.round(s.cash)} · debt ${s.debt} · runway ${runway(s) === Infinity ? 'profitable' : runway(s)}d · valuation ${s.valuation}`);
console.log(`revenue      : ${Math.round(dailyRevenue(s) * 30)}/mo · costs ${Math.round(dailyCosts(s) * 30)}/mo · net ${Math.round((dailyRevenue(s) - dailyCosts(s)) * 30)}/mo`);
console.log(`market       : ${Math.round(marketCustomers(s))} customers · share ${marketShare(s).toFixed(1)}% · products live ${s.products.filter(p => p.status === 'live').length}`);
console.log(`people       : ${s.employees.length} staff · heads ${s.employees.filter(e => e.head).length} · org ${Math.round(departmentPower(s, 'Research') * 100)} research / ${Math.round(departmentPower(s, 'Engineering') * 100)} eng`);
console.log(`tech         : models ${s.models.length} · best ${bestModelScore(s)} · research done ${s.stats.researchDone} · breakthroughs ${s.stats.breakthroughs} · incidents ${s.stats.incidents}`);
console.log(`knowledge    : ${FIELDS.map(f => `${f.id} ${s.knowledge[f.id] || 0}`).join(' · ')}`);
console.log(`race         : you ${agiProgress(s)}% · ${s.rivals.map(r => `${r.name.split(' ')[0]} ${r.agiSeen}±`).join(' · ')} · winner ${s.agiRace.winner || 'none'}`);
console.log(`world        : automation ${s.economy.automation.toFixed(1)}% · unemployment ${s.economy.unemployment.toFixed(1)}% · index ${Math.round(s.economy.marketIndex)} · listed ${s.market.listed}`);
console.log(`board        : meetings ${s.board.meetings} · met ${s.board.completed} · missed ${s.board.failed} · confidence ${Math.round(s.confidence)}`);
console.log(`victories    : ${victoryProgress(s).map(v => `${v.id} ${v.progress}%`).join(' · ')}`);
