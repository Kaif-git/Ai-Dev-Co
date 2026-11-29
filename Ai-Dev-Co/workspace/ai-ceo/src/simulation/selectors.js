// Derived values: everything the UI and the systems read but never store.
// Systems interact through these selectors, which is how departments, offices,
// startups and the economy reach the simulation instead of sitting in menus.
import {
  AGI_REQUIREMENTS, DEPARTMENT_BY_ID, FACILITIES, FACILITY_BY_ID, INFRASTRUCTURE, PRICING_BY_ID,
  PRODUCT_BY_ID, SPECIALIZATION_BY_ID, TUNING, TRAITS, KNOWLEDGE_FOR, STARTUP_CATEGORIES, VICTORY_CONDITIONS,
} from './content.js';
import { DAYS_PER_MONTH, clamp } from './format.js';

export const traitOf = id => TRAITS.find(t => t.id === id) || {};
export const salaryTotal = s => s.employees.reduce((a, e) => a + e.salary, 0);
export const marketRate = (s, e) => Math.round((2400 + e.skill * 105 + (e.experience || 0) * 25 + (e.department === 'Research' ? 1500 : 0)) / 50) * 50;
export const payFairness = e => clamp(e.salary / Math.max(1, marketRate(null, e)), 0.4, 1.6);

/** One employee's usable output: skill, mood, seniority, trait and management structure. */
export function effectiveness(s, e) {
  const trait = traitOf(e.trait);
  const workload = orgEfficiency(s);
  const fair = clamp(0.72 + payFairness(e) * 0.3, 0.72, 1.2);
  return (e.skill || 0) * (0.6 + (e.morale || 60) / 250) * (1 + (e.experience || 0) / 450)
    * (trait.research || 1) * 1 * fair * workload * (e.head ? 1.12 : 1);
}

export function departmentTeam(s, department) { return s.employees.filter(e => e.department === department); }

export function departmentHead(s, department) { return departmentTeam(s, department).find(e => e.head) || null; }

/** Normalised 0–1 department capability including staffing depth and leadership. */
export function departmentPower(s, department) {
  const team = departmentTeam(s, department);
  const def = DEPARTMENT_BY_ID[department];
  if (!team.length) return 0;
  const avg = team.reduce((a, e) => a + effectiveness(s, e), 0) / team.length / 100;
  const depth = Math.min(1, team.length / (def?.desired || 4));
  const leadership = departmentHead(s, department) ? 1 + (departmentHead(s, department).leadership || 50) / 400 : 0.75;
  return clamp(avg * (0.55 + 0.45 * depth) * leadership, 0, 1.6);
}

/** Span of control: a founder can hold ~6 reports; every appointed head buys 7 more. */
export function orgCapacity(s) {
  const heads = s.employees.filter(e => e.head).length;
  return TUNING.orgCapacityBase + heads * TUNING.orgCapacityPerHead + (departmentPower(s, 'People') > 0.4 ? 3 : 0);
}
export function orgEfficiency(s) {
  const over = Math.max(0, s.employees.length - orgCapacity(s));
  return clamp(1 - over * TUNING.orgPenaltyPerOverflow, 0.55, 1);
}

export const officeSlots = s => INFRASTRUCTURE.baseDeskSlots + facilityLevel(s, 'desk');
export const facilityLevel = (s, id) => Math.min(FACILITY_BY_ID[id]?.max || 0, s.office?.rooms?.[id] || 0);
export const officeUpkeep = s => FACILITIES.reduce((a, f) => a + f.upkeep * facilityLevel(s, f.id), 0);

/** Startup perks the player now owns (acquisitions only, per §6.3). */
export function perkMods(s) {
  const mods = { compute: 1, research: 1, adoption: 1, capability: 0, agiRate: 1, services: 0 };
  for (const st of s.startups) {
    if (!st.acquired) continue;
    const cat = STARTUP_CATEGORIES.find(c => c.id === st.categoryId) || {};
    if (cat.perkType === 'compute') mods.compute = Math.min(mods.compute, 1 - cat.perkValue);
    if (cat.perkType === 'research') mods.research = Math.max(mods.research, 1 + cat.perkValue);
    if (cat.perkType === 'adoption') mods.adoption += cat.perkValue;
    if (cat.perkType === 'capability') mods.capability += cat.perkValue;
    if (cat.perkType === 'model') mods.capability += cat.perkValue;
    if (cat.perkType === 'agi') mods.agiRate = Math.max(mods.agiRate, 1 + cat.perkValue);
    if (cat.perkType === 'revenue') mods.services += st.revenue / 12 * 0.06;
  }
  return mods;
}

/** One place where every organisational decision lands before it touches a system. */
export function modifiers(s) {
  const p = {
    Research: departmentPower(s, 'Research'), Engineering: departmentPower(s, 'Engineering'),
    Product: departmentPower(s, 'Product'), Infrastructure: departmentPower(s, 'Infrastructure'),
    Marketing: departmentPower(s, 'Marketing'), Sales: departmentPower(s, 'Sales'),
    Finance: departmentPower(s, 'Finance'), People: departmentPower(s, 'People'), Legal: departmentPower(s, 'Legal'),
  };
  const perk = perkMods(s);
  return {
    power: p, perk,
    researchSpeed: (1 + 0.45 * p.Research) * perk.research * (1 + 0.05 * facilityLevel(s, 'meeting') + 0.1 * facilityLevel(s, 'lab')),
    trainingSpeed: 1 + 0.4 * p.Engineering + 0.15 * p.Research,
    productSpeed: (1 + 0.4 * p.Product + 0.2 * p.Engineering) * (1 + 0.05 * facilityLevel(s, 'meeting')),
    usability: 0.8 + 0.35 * p.Product,
    computeCost: clamp((1 - 0.2 * p.Infrastructure) * perk.compute, 0.55, 1.2),
    inference: clamp((1 - 0.12 * p.Infrastructure) * perk.compute, 0.6, 1.2),
    marketing: 1 + 0.5 * p.Marketing,
    sales: 1 + 0.55 * p.Sales,
    churn: clamp(1 - 0.25 * p.Sales - 0.1 * p.Product - 0.15 * facilityLevel(s, 'lounge') / 2, 0.5, 1),
    overhead: clamp((1 - 0.15 * p.Finance), 0.75, 1) * (1 + 0.02 * Object.keys(s.office.rooms || {}).reduce((a, k) => a + s.office.rooms[k], 0)),
    retention: 1 + 0.6 * p.People + 0.3 * facilityLevel(s, 'lounge'),
    hiringFee: clamp(1 - 0.25 * p.People, 0.6, 1),
    legal: p.Legal,
    risk: clamp(1 - 0.35 * p.Legal - 0.2 * p.Infrastructure, 0.3, 1.2),
    terms: 1 + 0.25 * p.Finance,
    agiRate: perk.agiRate,
  };
}

/* ─────────────────────────── finance ─────────────────────────── */

export const activeProducts = s => s.products.filter(p => p.status === 'live');
export const pricingOf = p => PRICING_BY_ID[p.pricing] || PRICING_BY_ID.subscription;
export const payingShare = p => ({ subscription: 1, enterprise: 1, usage: 0.9, advertising: 0, freemium: 0.06, subsidy: 1 }[p.pricing] ?? 1);
export const payingCustomers = p => Math.round(p.customers * payingShare(p));

export function productRevenue(s, p) {
  if (p.status !== 'live') return 0;
  const pricing = pricingOf(p);
  if (p.pricing === 'advertising') return p.customers * 2.4 / DAYS_PER_MONTH;
  return p.customers * p.price * pricing.arpu / DAYS_PER_MONTH;
}
export function productInference(s, p) {
  if (p.status !== 'live') return 0;
  const pricing = pricingOf(p);
  const efficiency = 1 - clamp(s.knowledge.efficiency || 0, 0, 100) / 170;
  return p.customers * INFRASTRUCTURE.inferencePerCustomer * pricing.inference * efficiency * modifiers(s).inference;
}
export const dailyRevenue = s => activeProducts(s).reduce((a, p) => a + productRevenue(s, p), 0) + perkMods(s).services;
export const dailyInference = s => activeProducts(s).reduce((a, p) => a + productInference(s, p), 0);
export function dailyCompute(s) {
  const m = modifiers(s);
  const owned = s.computeOwned || 0;
  const cloud = Math.max(0, s.compute - owned);
  const used = computeUsed(s);
  return (INFRASTRUCTURE.baseLoad + cloud * INFRASTRUCTURE.cloudUnitCost + owned * INFRASTRUCTURE.ownedUnitCost + used * 0.5) * m.computeCost;
}
export const dailyOverhead = s => (TUNING.baseOverhead + officeUpkeep(s)) * modifiers(s).overhead;
export const dailyMarketing = s => s.marketing / DAYS_PER_MONTH;
export const dailyInterest = s => s.debt * (s.debtRate || 0.008) / DAYS_PER_MONTH;
export const dailyCosts = s => dailyCompute(s) + dailyInference(s) + dailyOverhead(s) + dailyMarketing(s) + salaryTotal(s) / DAYS_PER_MONTH + dailyInterest(s);
export const dailyGross = s => dailyRevenue(s) - dailyCompute(s) - dailyInference(s);
export const dailyOperating = s => dailyGross(s) - salaryTotal(s) / DAYS_PER_MONTH - dailyOverhead(s) - dailyMarketing(s);
export const burnRate = s => Math.max(0, dailyCosts(s) - dailyRevenue(s));
export const runway = s => { const b = burnRate(s); return b > 1 ? Math.max(0, Math.floor(s.cash / b)) : Infinity; };
export const computeUsed = s => s.research.filter(r => r.status === 'active').reduce((a, r) => a + r.compute, 0)
  + s.models.filter(m => m.status === 'training').reduce((a, m) => a + m.compute, 0);
export const freeCompute = s => Math.max(0, s.compute - computeUsed(s));
export const portfolioValue = s => s.startups.reduce((a, st) => a + (st.failed ? 0 : st.valuation * st.stake / 100), 0)
  + s.rivals.reduce((a, r) => a + (r.stock || 0) * (r.shares || 0), 0);

export function valueCompany(s) {
  const m = modifiers(s);
  const annual = dailyRevenue(s) * 365;
  const intellectual = Object.values(s.knowledge).reduce((a, b) => a + b, 0) * TUNING.knowledgeValue;
  const brand = Math.max(0, s.reputation - 40) * 30000;
  const frontier = Math.max(0, bestModelScore(s) - 45) * 260000;
  const people = s.employees.length * 65000;
  const assets = s.startups.filter(st => st.acquired).reduce((a, st) => a + st.valuation * 0.6, 0);
  const profitFactor = dailyOperating(s) > 0 ? 1 : 0.72;
  s.valuation = Math.max(100000, Math.round((s.cash - s.debt) + annual * TUNING.valuationRevenueMultiple * m.terms * profitFactor
    + intellectual + brand + frontier + people + portfolioValue(s) * 0.55 + assets + s.products.length * 80000));
  return s.valuation;
}

/* ─────────────────────────── models & frontier ─────────────────────────── */

export const modelScore = m => Math.round(Object.values(m.capabilities).reduce((a, b) => a + b, 0) / Object.keys(m.capabilities).length);
export const completedModels = s => s.models.filter(m => m.status !== 'training');
export const bestModel = s => [...completedModels(s)].sort((a, b) => modelScore(b) - modelScore(a))[0] || null;
export const bestModelScore = s => bestModel(s) ? modelScore(bestModel(s)) : 0;
export const rivalFrontier = s => Math.max(0, ...s.rivals.map(r => r.quality));
/** The public benchmark everyone is measured against; it drifts upward over time. */
export const frontierQuality = s => Math.max(bestModelScore(s), rivalFrontier(s)) + Math.min(12, s.day / 60);

/** Weighted capability score of a model for one product category (§10.1 × §11.2). */
export function modelFit(s, m, typeId) {
  const type = PRODUCT_BY_ID[typeId];
  if (!m || !type) return 0;
  const weights = type.capabilities;
  let total = 0, score = 0;
  for (const [key, weight] of Object.entries(weights)) {
    const specialization = SPECIALIZATION_BY_ID[m.specialization];
    const focusBonus = specialization?.focus?.includes(key) ? 6 : specialization?.focus?.length ? -3 : 0;
    score += clamp((m.capabilities[key] || 0) + focusBonus, 0, 100) * weight;
    total += weight;
  }
  return Math.round(score / (total || 1));
}

export const industryBenchmark = s => Math.round(clamp(28 + s.day * TUNING.frontierDrift + rivalFrontier(s) * 0.35, 0, 98));
export const isObsolete = (s, p) => p.status === 'live' && p.quality < industryBenchmark(s) - 18;

/* ─────────────────────────── market & economy ─────────────────────────── */

export const marketCustomers = s => activeProducts(s).reduce((a, p) => a + p.customers, 0);
export function marketShare(s) {
  const yours = marketCustomers(s);
  const rival = s.rivals.reduce((a, r) => a + r.customers, 0);
  return (yours + rival) > 0 ? yours / (yours + rival + 12000) * 100 : 0;
}
export function segmentShare(s, segment) {
  const yours = activeProducts(s).filter(p => PRODUCT_BY_ID[p.type]?.segment === segment).reduce((a, p) => a + p.customers, 0);
  const rival = s.rivals.reduce((a, r) => a + r.products.filter(x => PRODUCT_BY_ID[x.type]?.segment === segment).reduce((b, x) => b + x.customers, 0), 0);
  return (yours + rival) > 0 ? yours / (yours + rival) * 100 : 0;
}
export function segmentsLed(s, threshold = 30) {
  const segments = [...new Set(Object.values(PRODUCT_BY_ID).map(p => p.segment))];
  return segments.filter(seg => segmentShare(s, seg) >= threshold);
}

/* ─────────────────────────── AGI race ─────────────────────────── */

/**
 * AGI is assessed per model, not per company average: one system has to satisfy the
 * whole protocol. The strongest candidate (most requirements met, then highest score)
 * is reported so specialised models cannot accidentally qualify.
 */
export function agiCandidates(s) {
  return completedModels(s).filter(m => m.status === 'released' || m.status === 'ready').map(m => {
    const rows = AGI_REQUIREMENTS.map(r => ({ ...r, value: m.capabilities[r.key] || 0, met: (m.capabilities[r.key] || 0) >= r.threshold }));
    return { model: m, rows, met: rows.filter(r => r.met).length, score: modelScore(m), all: rows.every(r => r.met) };
  }).sort((a, b) => b.met - a.met || b.score - a.score);
}
export const agiCapabilities = s => (agiCandidates(s)[0]?.rows || AGI_REQUIREMENTS.map(r => ({ ...r, value: 0, met: false })));
export const agiModel = s => agiCandidates(s)[0]?.model || null;
export const agiProgress = s => {
  const candidates = agiCandidates(s);
  if (!candidates.length) return 0;
  const best = candidates[0];
  const coverage = best.rows.reduce((a, c) => a + Math.min(100, c.value / c.threshold * 100), 0) / best.rows.length;
  const breadth = best.met / best.rows.length * 100;
  return Math.round(coverage * 0.55 + breadth * 0.45);
};
export const isAGI = s => !!s.agiRace.requirementsMet;
/** Rival AGI is hidden; the player only ever sees a noisy estimate (§16.2). */
export const rivalAgiEstimate = r => Math.round(clamp((r.agiSeen || 0) + (r.intel ? 0 : 0), 0, 100));
export const rivalAgiBand = r => Math.max(4, Math.round(26 - (r.intel || 0) * 8));

export function raceStandings(s) {
  const yours = { id: 'player', name: s.name, short: (s.name[0] || 'A').toLowerCase(), color: '#789b72', progress: agiProgress(s), estimated: false, leader: false, won: s.agiRace.winner === 'player' };
  const rivals = s.rivals.map(r => ({
    id: r.id, name: r.name, short: r.short, color: r.color, progress: rivalAgiEstimate(r),
    band: rivalAgiBand(r), estimated: true, won: s.agiRace.winner === r.id,
  }));
  return [yours, ...rivals].sort((a, b) => b.progress - a.progress).map((row, i, all) => ({ ...row, rank: i + 1, leader: i === 0 }));
}

/* ─────────────────────────── board metrics ─────────────────────────── */

export function boardMetrics(s) {
  const revenue = dailyRevenue(s), costs = dailyCosts(s), previous = s.statements[0];
  const best = bestModel(s);
  return {
    profit: (revenue - costs) * DAYS_PER_MONTH,
    runway: runway(s) === Infinity ? 9999 : runway(s),
    share: marketShare(s),
    cash: s.cash,
    debt: s.debt,
    capability: bestModelScore(s),
    researchDone: s.stats.researchDone,
    products: s.products.filter(p => p.status === 'live').length,
    models: s.models.filter(m => m.status !== 'training').length,
    customers: marketCustomers(s),
    valuation: s.valuation,
    revenueGrowth: s.counters.revenueAnchor > 0 ? (revenue * DAYS_PER_MONTH / s.counters.revenueAnchor - 1) * 100 : (revenue * DAYS_PER_MONTH) / 1000,
    growth: previous && previous.revenue > 0 ? (s.monthly.revenue / previous.revenue - 1) * 100 : s.monthly.revenue / 5000,
    bestModel: best ? modelScore(best) : 0,
    automation: s.economy.automation,
    reputation: s.reputation,
    employment: s.economy.employment,
  };
}

export const directorPriorityValue = (director, metrics) => ({
  profit: clamp(50 + metrics.profit / 40000, 0, 100),
  capability: clamp(metrics.capability * 1.15, 0, 100),
  share: clamp(metrics.share * 2.6, 0, 100),
  runway: clamp(metrics.runway / 2, 0, 100),
  growth: clamp(50 + metrics.growth * 2, 0, 100),
}[director.metric] ?? 50);

/* ─────────────────────────── victory paths ─────────────────────────── */

/**
 * Each victory is a conjunction of requirements, so progress is the *weakest*
 * component rather than an average. No path can be farmed by a single number.
 */
export function victoryProgress(s) {
  const metrics = boardMetrics(s);
  const rivalBest = Math.max(0, ...s.rivals.map(rivalValuation));
  const components = {
    technological: [agiProgress(s), s.agiRace.rivalWon ? 0 : 100],
    financial: [
      clamp(Math.log10(Math.max(10, s.valuation)) - 6.4, 0, 100),
      metrics.profit > 0 ? 100 : 40,
      s.valuation > rivalBest ? 100 : clamp(s.valuation / rivalBest * 100, 0, 100),
    ],
    market: [marketShare(s) / 40 * 100, segmentsLed(s).length / 3 * 100],
    corporate: [s.board.completed / 8 * 100, s.confidence >= 40 ? 100 : 40],
    legacy: [s.economy.automation / 65 * 100, s.reputation / 70 * 100, clamp((35 - s.economy.instability) / 35 * 100, 0, 100)],
  };
  return VICTORY_CONDITIONS.map(v => ({
    ...v,
    progress: Math.round(clamp(Math.min(...components[v.id]), 0, 100)),
    blockers: components[v.id].map(value => Math.round(clamp(value, 0, 100))).filter(value => value < 100),
    achieved: s.victories.achieved.includes(v.id),
  }));
}

/** Rough public valuation of a rival, used for trading and the financial victory. */
export function rivalValuation(r) {
  const revenue = r.customers * r.price * 12;
  return Math.round(Math.max(2000000, revenue * 4 + r.cash * 1.2 + Math.pow(Math.max(0, r.quality - 30), 2) * 24000));
}

/** Products priced below their own inference cost — deliberate or accidental subsidy. */
export const subsidisedProducts = s => activeProducts(s).filter(p => productRevenue(s, p) > 0 && productRevenue(s, p) < productInference(s, p));
/** Gross margin per product, used by the Finance and Products screens. */
export const productMargin = (s, p) => productRevenue(s, p) - productInference(s, p);
