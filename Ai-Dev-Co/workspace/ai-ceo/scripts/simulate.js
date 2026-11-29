// Headless playthrough harness: balances the simulation without opening a browser.
// Usage: node scripts/simulate.js [days] [scenario] [seed]
import { createGame, applyAction, advanceDay, dailyRevenue, dailyCosts, runway, marketShare, agiProgress, victoryProgress, boardMetrics, bestModelScore, marketCustomers } from '../src/simulation/engine.js';
import { FIELDS, PRODUCT_TYPES, SPECIALIZATIONS } from '../src/simulation/content.js';

const days = Number(process.argv[2] || 240);
const scenario = process.argv[3] || 'bootstrapped';
const quiet = process.argv.includes('--quiet');
let s = createGame('Atlas Intelligence', scenario);
const log = (...a) => !quiet && console.log(...a);
const act = (type, payload) => { s = applyAction(s, { type, payload }); if (s.notice?.error) log('  ! ' + s.notice.text); };

const step = n => { for (let i = 0; i < n; i++) { s = advanceDay(s); if (s.pendingEvent) resolveFirst(); if (s.outcome) break; } };
const resolveFirst = () => { const o = s.pendingEvent.options[0]; act('RESOLVE_EVENT', { id: o.id }); };

log(`Day 0 · cash ${Math.round(s.cash)} · ${s.employees.length} staff · ${s.compute} compute`);
act('HIRE', { id: 'c2' });                    // engineer
act('HIRE', { id: 'c4' });                    // growth
act('PRODUCT', { name: 'Atlas Chat', type: 'chatbot', model: 'm0', price: 20, pricing: 'subscription' });
step(8);
act('LAUNCH', { id: s.products[0].id });
log(`Day ${s.day} · launched · cash ${Math.round(s.cash)} · runway ${runway(s)}`);
step(22);
act('RESEARCH', { field: 'efficiency', team: s.employees.filter(e => e.department === 'Research').map(e => e.id), budget: 40000, compute: 40, policy: 'Proprietary' });
step(30);
act('TRAIN', { name: 'Atlas 1.0', budget: 140000, compute: 100, specialization: 'general' });
step(40);
if (s.cash < 300000) act('FUNDRAISE', { round: 'seed' });
step(30);
log(`Day ${s.day} · cash ${Math.round(s.cash)} · revenue/day ${Math.round(dailyRevenue(s))} · costs/day ${Math.round(dailyCosts(s))} · customers ${Math.round(marketCustomers(s))} · share ${marketShare(s).toFixed(1)}% · best model ${bestModelScore(s)}`);
step(days - s.day);

const metrics = boardMetrics(s);
console.log(`\n── ${days} simulated days · scenario: ${scenario} ──`);
console.log(`outcome      : ${s.outcome ? (s.outcome.won ? 'WON · ' + s.outcome.title : 'LOST · ' + s.outcome.title) : 'running'}`);
console.log(`cash / debt  : ${Math.round(s.cash)} / ${s.debt} · runway ${runway(s) === Infinity ? 'profitable' : runway(s) + 'd'}`);
console.log(`revenue      : ${Math.round(dailyRevenue(s) * 30)}/mo · costs ${Math.round(dailyCosts(s) * 30)}/mo · margin ${Math.round(dailyRevenue(s) - dailyCosts(s))}/day`);
console.log(`customers    : ${Math.round(marketCustomers(s))} · share ${marketShare(s).toFixed(1)}%`);
console.log(`company      : valuation ${s.valuation} · confidence ${Math.round(s.confidence)} · reputation ${Math.round(s.reputation)}`);
console.log(`people       : ${s.employees.length} staff · morale ${Math.round(s.employees.reduce((a, e) => a + e.morale, 0) / s.employees.length)} · hires ${s.stats.hires} · resignations/poach ${s.stats.poached}`);
console.log(`tech         : research done ${s.stats.researchDone} · models ${s.models.length} · best ${bestModelScore(s)} · releases ${s.stats.releases} · incidents ${s.stats.incidents}`);
console.log(`world        : automation ${s.economy.automation.toFixed(1)}% · unemployment ${s.economy.unemployment.toFixed(1)}% · index ${Math.round(s.economy.marketIndex)} · instability ${Math.round(s.economy.instability)}`);
console.log(`race         : you ${agiProgress(s)}% · ${s.rivals.map(r => `${r.name.split(' ')[0]} ${r.agiSeen}%`).join(' · ')} · winner ${s.agiRace.winner || 'none'}`);
console.log(`board        : meetings ${s.board.meetings} · objectives met ${s.board.completed} · missed ${s.board.failed} · warning ${s.board.warning}`);
console.log(`victories    : ${victoryProgress(s).map(v => `${v.id} ${v.progress}%`).join(' · ')}`);
console.log(`feed/events  : ${s.feed.length} posts · ${s.events.length} events · statements ${s.statements.length}`);
