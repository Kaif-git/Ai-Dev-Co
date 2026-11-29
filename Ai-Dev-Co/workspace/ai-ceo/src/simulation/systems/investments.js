// Venture portfolio manager (GDD §6). Startups live independent lives: rounds,
// growth, failure, exits — and your stake can be diluted or bought out.
import { DEBT_BY_ID, FUNDING_ROUNDS, STARTUP_CATEGORIES, TUNING } from '../content.js';
import { clamp } from '../format.js';
import { chance, pick, random } from '../rng.js';
import { portfolioValue } from '../selectors.js';
import { addCash, event, ledger, money, notice, post, spend, uid } from '../helpers.js';

const CATALOGUE = [
  ['Tensor Forge', 'Orchestration for distributed GPU workloads.'], ['Synapse Data', 'High-quality, consented training datasets.'],
  ['Kinetic Labs', 'General-purpose control for real-world robots.'], ['Meridian Chip', 'Accelerators designed around inference economics.'],
  ['Verity AI', 'Evaluation and red-team tooling for deployed models.'], ['Cadence Robotics', 'Warehouse automation with learned manipulation.'],
  ['Praxis Workflow', 'Agents that survive contact with enterprise IT.'], ['Lumen Bio', 'Structure prediction for early-stage drug work.'],
  ['Arcline Grid', 'Energy scheduling for data centre campuses.'], ['Papertrail Legal', 'Contract intelligence for in-house teams.'],
  ['Northwind Support', 'Voice-first service automation.'], ['Atlas Metrics', 'Observability for model behaviour in production.'],
];

export function refreshStartups(s) {
  if (s.day % 60 !== 0) return s;
  const live = s.startups.filter(st => !st.failed && !st.acquired);
  if (live.length >= 5) return s;
  const category = pick(s, STARTUP_CATEGORIES);
  const [name, description] = pick(s, CATALOGUE);
  if (s.startups.some(st => st.name === name)) return s;
  const valuation = Math.round((500000 + random(s) * 4000000) / 10000) * 10000;
  s.startups.push({
    id: uid(s, 'startup'), name, category: category.name, categoryId: category.id, description,
    valuation, revenue: Math.round(valuation * (0.02 + random(s) * 0.09)), growth: category.growth, risk: category.risk,
    stage: pick(s, ['Seed', 'Series A', 'Series B']), stake: 0, acquired: false, failed: false, integration: 0,
    perk: perkText(category), color: pick(s, ['#b8d4c4', '#c8bfdd', '#dfc49f', '#bcd0dd', '#d9c1c7']),
  });
  s.startups = s.startups.slice(-9);
  event(s, `A new opportunity: ${name}`, `${category.name}. ${description} Asking valuation ${money(valuation)}.`, 'investment', 'neutral');
  return s;
}

const perkText = cat => ({
  compute: `Acquiring ${cat.name} cuts compute and inference costs by ${Math.round(cat.perkValue * 100)}%.`,
  research: `Acquiring accelerates research output by ${Math.round(cat.perkValue * 100)}%.`,
  capability: `Acquired robotics teams add ${cat.perkValue} robotics capability to new models.`,
  model: `Acquired researchers add ${cat.perkValue} points across every capability of new models.`,
  adoption: `Acquiring improves customer acquisition by ${Math.round(cat.perkValue * 100)}%.`,
  revenue: `Adds recurring services revenue while you hold it.`,
  agi: `Acquiring speeds your frontier programme by ${Math.round(cat.perkValue * 100)}%.`,
}[cat.perkType] || 'Strategic benefit on acquisition.');

export function tickStartups(s) {
  for (const st of s.startups) {
    if (st.failed || st.acquired) { if (st.acquired && st.integration > 0) st.integration -= 1; continue; }
    st.valuation = Math.max(120000, st.valuation * (1 + st.growth / 7 + (random(s) - 0.5) * 0.03) * (0.96 + s.economy.marketIndex / 2500));
    st.revenue = Math.max(0, st.revenue * (1 + st.growth / 10 + (random(s) - 0.5) * 0.04));
    // Down rounds and failures are the whole point of venture risk.
    if (chance(s, st.risk / 30 + (s.economy.recession ? 0.004 : 0))) {
      st.failed = true;
      event(s, `${st.name} has folded`, st.stake ? `Your ${st.stake}% stake has been written down to zero.` : 'The startup ran out of funding. You watched it happen.', 'investment', 'bad');
      continue;
    }
    if (chance(s, 0.006) && st.stage !== 'Series B') {
      st.stage = st.stage === 'Seed' ? 'Series A' : 'Series B';
      st.valuation = Math.round(st.valuation * (1.4 + random(s) * 0.8));
      if (st.stake && chance(s, 0.4)) {
        const before = st.stake; st.stake = Math.round(st.stake * 0.82);
        event(s, `${st.name} priced a new round`, `Your stake diluted from ${before}% to ${st.stake}%. The valuation more than absorbed it.`, 'investment', 'neutral');
      }
    }
    if (st.stake >= 15 && chance(s, 0.004) && st.valuation > 6000000) {
      const proceeds = Math.round(st.valuation * st.stake / 100 * (0.9 + random(s) * 0.5));
      addCash(s, proceeds, `${st.name} secondary sale`, 'Investment');
      st.stake = Math.round(st.stake * 0.5);
      event(s, `Partial exit from ${st.name}`, `A secondary sale returned ${money(proceeds)}. You still hold ${st.stake}%.`, 'investment', 'good');
    }
  }
  return s;
}

export function invest(s, { id, amount, acquire }) {
  const st = s.startups.find(x => x.id === id);
  if (!st || st.failed) return notice(s, 'That company is no longer investable.', true);
  if (st.acquired) return notice(s, 'You already control this company.', true);
  if (acquire) {
    const cost = Math.round(st.valuation * (100 - st.stake) / 100 * TUNING.controlPremium);
    if (spend(s, cost, `Acquire ${st.name}`, 'Investment')) return s;
    st.acquired = true; st.stake = 100; st.integration = TUNING.integrationDays; s.stats.acquisitions += 1;
    const hires = Math.min(3, 1 + Math.floor(random(s) * 3));
    for (let i = 0; i < hires; i++) {
      const role = pick(s, [['Research scientist', 'Research'], ['ML engineer', 'Engineering'], ['Solutions architect', 'Sales'], ['Data engineer', 'Infrastructure']]);
      s.employees.push({ id: uid(s, 'employee'), name: `Acquired hire ${i + 1}`, role: role[0], department: role[1], skill: Math.round(70 + random(s) * 20), creativity: Math.round(60 + random(s) * 30), intelligence: Math.round(70 + random(s) * 22), experience: Math.round(20 + random(s) * 40), leadership: Math.round(40 + random(s) * 30), communication: Math.round(50 + random(s) * 30), salary: Math.round((9000 + random(s) * 3500) / 100) * 100, morale: 68, color: '#c8cfe0', trait: 'Pragmatic', ambition: 60, tenure: 0, head: false, training: 0 });
    }
    event(s, `${st.name} acquired`, `${st.perk} ${hires} people arrive with the deal, and integration starts today: expect ${TUNING.integrationDays} days of friction.`, 'investment', 'good');
    return notice(s, `${st.name} acquired. Integration under way.`);
  }
  const cash = Number(amount) || Math.round(st.valuation * 0.15);
  if (cash < 10000) return notice(s, 'Minimum ticket is $10,000.', true);
  if (st.stake >= 100) return notice(s, 'You already own this company.', true);
  if (spend(s, cash, `Invest ${money(cash)} in ${st.name}`, 'Investment')) return s;
  const share = clamp(cash / st.valuation * 100, 0.1, 100 - st.stake);
  st.stake = Math.round((st.stake + share) * 10) / 10;
  return notice(s, `You now own ${st.stake}% of ${st.name}.`);
}

export function divest(s, id) {
  const st = s.startups.find(x => x.id === id);
  if (!st || !st.stake || st.acquired) return notice(s, 'There is nothing to sell here.', true);
  const proceeds = Math.round(st.valuation * st.stake / 100 * 0.88);
  addCash(s, proceeds, `Sold ${st.stake}% of ${st.name}`, 'Investment');
  event(s, `Sold your stake in ${st.name}`, `${money(proceeds)} returned at a 12% block discount.`, 'investment', 'neutral');
  st.stake = 0;
  return notice(s, `Stake sold for ${money(proceeds)}.`);
}

/* ─────────────────────────── capital structure (§5.4–5.5) ─────────────────────────── */

export function raiseRound(s, roundId) {
  const round = FUNDING_ROUNDS.find(r => r.id === roundId);
  if (!round) return notice(s, 'Unknown round.', true);
  if (s.valuation < round.minValuation) return notice(s, `${round.name} requires a ${money(round.minValuation)} valuation. You are at ${money(s.valuation)}.`, true);
  if (s.ownership - round.dilution < TUNING.minOwnership) return notice(s, `You cannot dilute founder ownership below ${TUNING.minOwnership}%.`, true);
  const premium = 1 + (s.reputation - 60) / 220 + (modifiers0(s) - 1);
  const cash = Math.round(round.amount * clamp(premium, 0.7, 1.6));
  s.cash += cash; s.ownership -= round.dilution; s.raised += 1;
  s.confidence = clamp(s.confidence + round.confidence, 0, 100);
  s.milestones.funded = true;
  ledger(s, `${round.name} · ${round.dilution}% equity`, cash, 'Funding');
  event(s, `${round.name} closed`, `${money(cash)} raised at ${money(s.valuation)} pre. Founder ownership is now ${Math.round(s.ownership)}%. Expectations came with the cheque.`, 'finance', 'good');
  post(s, 'Marcus Webb', '@marcusvc', 'Investor', `We just participated in ${s.name}'s ${round.name}. Betting on the team and the timeline.`, '#bbd1c2');
  return notice(s, `${round.name} complete: ${money(cash)} in cash, ${round.dilution}% dilution.`);
}

const modifiers0 = s => (s.statements[0]?.profit > 0 ? 0.12 : 0) + (marketShare0(s) > 15 ? 0.1 : 0);
const marketShare0 = s => s.products.filter(p => p.status === 'live').reduce((a, p) => a + p.customers, 0) / Math.max(1, s.rivals.reduce((a, r) => a + r.customers, 0) + s.products.filter(p => p.status === 'live').reduce((a, p) => a + p.customers, 0));

export function borrow(s, facilityId, amount) {
  const facility = DEBT_BY_ID[facilityId] || DEBT_BY_ID.vcdebt;
  if (facility.minValuation && s.valuation < facility.minValuation) return notice(s, `${facility.name} needs a ${money(facility.minValuation)} valuation.`, true);
  const value = Math.min(Number(amount) || facility.amount, facility.limit - s.debt);
  if (value <= 0) return notice(s, `You have no room left on this facility (${money(Math.max(0, facility.limit - s.debt))}).`, true);
  s.debt += value; s.debtRate = facility.rate; s.cash += value;
  ledger(s, `${facility.name} drawdown`, value, 'Funding');
  return notice(s, `Borrowed ${money(value)} at ${(facility.rate * 100).toFixed(2)}% monthly.`);
}

export function repay(s, amount) {
  const value = Math.min(s.debt, Number(amount) || 100000);
  if (!value) return notice(s, 'You have no outstanding debt.');
  if (spend(s, value, 'Debt repayment', 'Funding')) return s;
  s.debt -= value;
  return notice(s, `Repaid ${money(value)}. Outstanding debt ${money(s.debt)}.`);
}

export function goPublic(s) {
  if (s.market.listed) return notice(s, 'You are already listed.', true);
  if (s.valuation < TUNING.ipoValuation) return notice(s, `An IPO needs a ${money(TUNING.ipoValuation)} valuation.`, true);
  const offering = 0.2;
  const raised = Math.round(s.valuation * offering);
  s.market = { listed: true, sharePrice: +(s.valuation * (1 - offering) / 1000000).toFixed(2), sharesOutstanding: 1000000, raised, investorConfidence: s.confidence, history: [] };
  s.ownership = Math.round((s.ownership * (1 - offering)) * 10) / 10;
  s.cash += raised; s.milestones.listed = true; s.confidence = clamp(s.confidence + 6, 0, 100);
  ledger(s, 'Initial public offering · 20% sold', raised, 'Funding');
  event(s, `${s.name} lists on the exchange`, `IPO raised ${money(raised)} by selling 20% of the company. Your share price is now public, and so is every quarterly miss.`, 'finance', 'good');
  post(s, 'TechCurrent', '@techcurrent', 'Industry news', `${s.name} goes public. The first AI company of this cohort to test the open market.`, '#d9c9b5');
  return notice(s, `Listed. Raised ${money(raised)}. Your stake is now ${Math.round(s.ownership)}%.`);
}

export function tradeOwnStock(s, { sell, amount }) {
  if (!s.market.listed) return notice(s, 'Your company is not publicly listed.', true);
  const value = Number(amount);
  if (!Number.isFinite(value) || value <= 0) return notice(s, 'Enter a positive dollar amount.', true);
  const shares = Math.round(value / Math.max(0.01, s.market.sharePrice));
  const founderShares = Math.round(s.market.sharesOutstanding * s.ownership / 100);
  if (sell) {
    if (shares > founderShares - Math.round(s.market.sharesOutstanding * 25 / 100)) return notice(s, 'You cannot sell below a 25% personal stake.', true);
    s.ownership = Math.round((s.ownership - value / (s.market.sharePrice * s.market.sharesOutstanding) * 100) * 10) / 10;
    addCash(s, Math.round(value * 0.97), 'Founder share sale', 'Funding');
    s.confidence = clamp(s.confidence - 3, 0, 100);
    return notice(s, `Sold ${shares.toLocaleString()} shares. Ownership ${s.ownership}%. The board noticed.`);
  }
  if (spend(s, value, 'Share buyback', 'Funding')) return s;
  s.ownership = Math.round((s.ownership + value / (s.market.sharePrice * s.market.sharesOutstanding) * 100) * 10) / 10;
  return notice(s, `Bought back stock. Ownership ${s.ownership}%.`);
}

export function tickMarkets(s) {
  if (!s.market.listed) return s;
  const earnings = s.statements[0]?.profit || 0;
  const drift = noise(s, 0.012) + (earnings / Math.max(1, s.valuation)) * 40 + (s.economy.marketIndex - 100) / 5000 + (s.confidence - 60) / 40000;
  s.market.sharePrice = Math.max(0.5, +(s.market.sharePrice * (1 + drift)).toFixed(2));
  s.market.marketCap = Math.round(s.market.sharePrice * s.market.sharesOutstanding);
  s.market.history.push({ day: s.day, price: s.market.sharePrice });
  s.market.history = s.market.history.slice(-180);
  return s;
}
const noise = (s, spread) => (random(s) + random(s) + random(s) - 1.5) * spread * 1.4;
