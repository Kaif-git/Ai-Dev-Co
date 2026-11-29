// Public simulation facade. The UI and the tests only ever talk to this module,
// which keeps every presentation layer (React now, Godot later) on one contract:
//   createGame / applyAction / advanceDay / validSave + pure selectors.
export { createGame, generateCandidate, migrate } from './schema.js';
export { applyAction } from './commands.js';
export { advanceDay } from './systems/time.js';

export {
  activeProducts, agiCapabilities, agiProgress, bestModel, bestModelScore, boardMetrics, burnRate,
  computeUsed, dailyCompute, dailyCosts, dailyGross, dailyInference, dailyMarketing, dailyOperating,
  dailyOverhead, dailyRevenue, departmentHead, departmentPower, effectiveness, freeCompute, frontierQuality,
  isAGI, isObsolete, marketCustomers, marketRate, marketShare, modelFit, modelScore, modifiers,
  officeSlots, officeUpkeep, orgCapacity, orgEfficiency, payingCustomers, perkMods, portfolioValue,
  pricingOf, productInference, productRevenue, raceStandings, rivalAgiBand, rivalAgiEstimate, rivalValuation,
  runway, salaryTotal, segmentShare, segmentsLed, subsidisedProducts as subsidised, valueCompany, victoryProgress,
} from './selectors.js';
export { poachTarget, workloadLabel } from './systems/employees.js';
export { officeReport, roomPrice } from './systems/office.js';
export { agiSummary, assistantCapability } from './systems/agi.js';
export { objectiveProgress, formatMetric } from './systems/board.js';
export { runScore, VICTORY_TARGETS } from './systems/victory.js';
export { industryExpectation } from './systems/models.js';
export { DEFAULT_FLAGS } from './systems/events.js';

import { SAVE_VERSION } from './format.js';
import { migrate } from './schema.js';

/** Structural validation for anything coming from storage (§save contract). */
export function validSave(s) {
  if (!s || typeof s !== 'object') return false;
  if (![s.employees, s.models, s.products, s.research, s.rivals, s.history, s.startups, s.feed, s.events, s.ledger, s.statements, s.candidates].every(Array.isArray)) return false;
  if (!s.knowledge || !s.economy || !s.monthly || !s.office || !s.board || !s.agiRace || typeof s.name !== 'string') return false;
  if (s.employees.length < 1 || s.rivals.length < 1) return false;
  if (![s.day, s.seed, s.cash, s.debt, s.ownership, s.valuation, s.confidence, s.reputation, s.compute, s.serial].every(Number.isFinite)) return false;
  if (!s.employees.every(e => typeof e.id === 'string' && Number.isFinite(e.salary) && Number.isFinite(e.skill) && Number.isFinite(e.morale))) return false;
  if (!s.models.every(m => m.capabilities && Object.values(m.capabilities).every(Number.isFinite))) return false;
  if (!s.rivals.every(r => Number.isFinite(r.stock) && Number.isFinite(r.shares) && Number.isFinite(r.cash))) return false;
  if (!s.research.every(r => Array.isArray(r.team) && Number.isFinite(r.progress))) return false;
  if (!s.products.every(p => Number.isFinite(p.price) && Number.isFinite(p.customers) && Number.isFinite(p.quality))) return false;
  if (!s.board.directors.every(d => Number.isFinite(d.confidence) && typeof d.id === 'string')) return false;
  if (!s.economy.demand || !Array.isArray(s.economy.industries)) return false;
  if (s.pendingEvent && (!Array.isArray(s.pendingEvent.options) || !s.pendingEvent.options.every(o => typeof o.id === 'string' && typeof o.effect === 'string'))) return false;
  return true;
}

/** Load path: validate, migrate when possible, otherwise refuse the save. */
export function loadSave(raw) {
  if (validSave(raw)) return raw;
  const migrated = raw && raw.version !== SAVE_VERSION ? migrate(raw) : null;
  return migrated && validSave(migrated) ? migrated : null;
}
