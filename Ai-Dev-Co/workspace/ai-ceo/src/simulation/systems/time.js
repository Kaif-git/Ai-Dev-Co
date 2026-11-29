// Time manager (GDD §3). One day = 24 simulated hours; hours drive office and
// social activity, days drive economics, weeks drive talent, months close books,
// quarters meet the board. Blocking decisions pause everything.
import { DAYS_PER_MONTH, DAYS_PER_QUARTER, HOURS_PER_DAY } from '../format.js';
import { chance, random } from '../rng.js';
import { activeProducts, dailyCosts, dailyRevenue, freeCompute, marketCustomers, marketShare, modifiers, runway, salaryTotal, valueCompany } from '../selectors.js';
import { clone } from '../helpers.js';
import { closeMonth, postDaily } from './finance.js';
import { monthlyTraining, refreshCandidates, tickEmployees } from './employees.js';
import { tickResearch } from './research.js';
import { tickModels } from './models.js';
import { tickProducts } from './products.js';
import { tickRivals } from './market.js';
import { refreshStartups, tickMarkets, tickStartups } from './investments.js';
import { tickBoard, quarterlyReview } from './board.js';
import { tickEconomy } from './economy.js';
import { tickEvents, tickHour, tickIncidents } from './events.js';
import { tickRace } from './agi.js';
import { checkFailures, checkVictories, updateCounters } from './victory.js';

export function advanceDay(state) {
  if (state.outcome || state.pendingEvent) return state;
  const s = clone(state);
  s.day += 1;

  // Hourly layer: the office and the conversation move by the hour (§3.1).
  for (let hour = 0; hour < HOURS_PER_DAY; hour++) { s.hour = hour; tickHour(s); }
  s.hour = 9;

  postDaily(s);
  tickResearch(s);
  tickModels(s);
  tickProducts(s);
  tickEmployees(s);
  tickRivals(s);
  tickStartups(s);
  tickEconomy(s);
  tickMarkets(s);
  tickBoard(s);
  tickIncidents(s);
  tickRace(s);

  if (s.flags.enterprisePush > 0) s.flags.enterprisePush -= 1;
  if (s.flags.momentum > 0) s.flags.momentum -= 1;
  if (s.flags.subsidyWar > 0) s.flags.subsidyWar -= 1;
  if (s.flags.reskilling > 0) s.flags.reskilling -= 1;

  if (s.day % 7 === 0) refreshCandidates(s);
  if (s.day % DAYS_PER_MONTH === 0) { closeMonth(s); monthlyTraining(s); refreshStartups(s); checkVictories(s); }
  if (s.day % DAYS_PER_QUARTER === 0) quarterlyReview(s);
  else tickEvents(s);

  updateCounters(s);
  valueCompany(s);
  recordHistory(s);
  checkFailures(s);
  return s;
}

function recordHistory(s) {
  s.history.push({
    day: s.day, cash: Math.round(s.cash), revenue: Math.round(dailyRevenue(s) * DAYS_PER_MONTH),
    expenses: Math.round(dailyCosts(s) * DAYS_PER_MONTH), valuation: s.valuation,
    customers: Math.round(marketCustomers(s)), share: +marketShare(s).toFixed(2),
    automation: +s.economy.automation.toFixed(2), employment: +s.economy.employment.toFixed(2),
    marketIndex: Math.round(s.economy.marketIndex), sharePrice: s.market.sharePrice,
  });
  s.history = s.history.slice(-240);
}
