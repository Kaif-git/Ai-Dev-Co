// Global economy simulation (GDD §14). Capability + deployed AI work drive
// automation; automation drives employment; employment feeds back into demand
// for the player's own products. The world reacts to success, not just effort.
import { INDUSTRIES, TUNING } from '../content.js';
import { clamp, DAYS_PER_MONTH } from '../format.js';
import { chance, noise, random } from '../rng.js';
import { activeProducts, frontierQuality, modifiers } from '../selectors.js';
import { PRODUCT_BY_ID } from '../content.js';
import { event, post } from '../helpers.js';

export function initEconomy() {
  return {
    employment: 95.8, unemployment: 4.2, productivity: 100, automation: 2.4, sentiment: 64,
    inflation: 2.1, interestRate: 0.008, marketIndex: 100, bubble: 0, instability: 0, recession: false,
    displacedJobs: 0, wageGrowth: 2.4,
    demand: { consumer: 1, developer: 1, enterprise: 1, specialized: 1 },
    industries: INDUSTRIES.map(i => ({ ...i, automation: clamp(1.5 * i.exposure, 0, 100) })),
  };
}

export function tickEconomy(s) {
  const e = s.economy;
  const m = modifiers(s);
  const frontier = frontierQuality(s);

  // How much economically valuable work existing models can actually do.
  const deployed = activeProducts(s).reduce((a, p) => a + p.customers * (PRODUCT_BY_ID[p.type]?.automation || 0.001), 0)
    + s.rivals.reduce((a, r) => a + r.customers * 0.0002, 0);
  const target = clamp(2 + Math.max(0, frontier - 35) * 0.3 + Math.min(30, deployed / 4), 0, 88);
  e.automation += (target - e.automation) * 0.004;

  let displacement = 0, weights = 0;
  for (const industry of e.industries) {
    const goal = clamp(e.automation * industry.exposure, 0, 100);
    industry.automation += (goal - industry.automation) * 0.004;
    displacement += industry.automation * industry.weight; weights += industry.weight;
  }
  displacement /= weights;

  e.unemployment = clamp(4.2 + displacement * 0.42 - (e.productivity - 100) * 0.05 + (e.recession ? 2.4 : 0), 3.4, 38);
  e.employment = 100 - e.unemployment;
  e.displacedJobs = Math.round(displacement * 180000 / 1000) * 1000;
  e.productivity = 100 + displacement * 0.55 + Math.max(0, frontier - 30) * 0.05;
  e.wageGrowth = clamp(2.4 - displacement * 0.05 + (e.productivity - 100) * 0.02, -4, 8);
  e.inflation = clamp(e.inflation + noise(s, 0.06) - (e.recession ? 0.02 : 0) + displacement * 0.004, 0.2, 9);
  e.interestRate = clamp(0.006 + e.inflation / 1400 + (e.recession ? -0.001 : 0), 0.002, 0.02);

  // Sentiment: results, incidents and news move it; it mean-reverts slowly.
  const momentum = s.monthly.revenue > 0 && s.statements[0]?.revenue > 0 ? s.monthly.revenue / s.statements[0].revenue - 1 : 0;
  e.sentiment = clamp(e.sentiment + momentum * 8 + noise(s, 1.1) + (s.stats.incidents ? -0.05 * s.stats.incidents : 0) - (e.unemployment > 12 ? 0.05 : 0), 20, 92);

  // Demand per segment — this is where automation bites the player's own revenue.
  e.demand.consumer = clamp(1.06 - (e.unemployment - 4.2) / 26, 0.5, 1.18) * (e.recession ? 0.78 : 1) * (0.88 + e.sentiment / 320);
  e.demand.enterprise = clamp(1 + (e.productivity - 100) / 50 - (e.recession ? 0.12 : 0), 0.7, 1.6);
  e.demand.developer = clamp(1 + (e.productivity - 100) / 90 - (e.industries.find(i => i.id === 'software')?.automation || 0) / 400, 0.7, 1.45);
  e.demand.specialized = clamp(1 + e.automation / 220, 0.9, 1.45);

  // Markets: prices run ahead of earnings, which stores up a correction.
  const earnings = Math.max(0, dailyEarnings(s));
  e.marketIndex = Math.max(20, e.marketIndex * (1 + noise(s, 0.006) + (e.sentiment - 60) / 24000 + (e.recession ? -0.0025 : 0.0009)));
  e.bubble = clamp((e.marketIndex - 100) / 100 - earnings * 0.0000002, -0.4, 1.2);
  e.instability = clamp((e.unemployment - 9) * 2.6 + Math.max(0, e.bubble) * 45 + (e.automation > 45 ? (e.automation - 45) * 0.4 : 0) - m.power.Legal * 12, 0, 100);
  if (!e.recession && e.instability > 68 && chance(s, 0.004)) {
    e.recession = true;
    event(s, 'A correction arrives', 'AI equities fall hard and enterprise budgets freeze. Demand for consumer and enterprise AI both soften.', 'economy', 'bad');
    post(s, 'TechCurrent', '@techcurrent', 'Industry news', 'The AI trade unwinds. Analysts blame valuations, hiring and a shortage of patience.', '#d9c9b5');
  } else if (e.recession && e.instability < 40 && chance(s, 0.01)) {
    e.recession = false;
    event(s, 'The economy stabilises', 'Recovery is uneven, but purchasing power is returning to the consumer segment.', 'economy', 'good');
  }
  return s;
}

const dailyEarnings = s => (s.monthly.revenue - s.monthly.compute - s.monthly.payroll - s.monthly.overhead) / DAYS_PER_MONTH;

/** Public reaction to automation — the reputational cost of displacing work. */
export function automationBacklash(s) {
  const e = s.economy;
  if (e.unemployment < 11) return 0;
  return clamp((e.unemployment - 11) / 20, 0, 1) * (activeProducts(s).length ? 1 : 0.3);
}
