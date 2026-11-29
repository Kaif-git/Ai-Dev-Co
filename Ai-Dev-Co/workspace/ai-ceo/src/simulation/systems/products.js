// Product manager (GDD §11). A strong model is not a strong product: pricing model,
// marketing, reputation, rivals and the state of the economy all decide adoption.
import { PRICING_BY_ID, PRODUCT_BY_ID, RELEASE_CHANNELS, TUNING } from '../content.js';
import { clamp } from '../format.js';
import { chance, noise, random } from '../rng.js';
import { activeProducts, departmentPower, industryBenchmark, modelFit, modelScore, modifiers, payingShare, pricingOf, productInference, productRevenue } from '../selectors.js';
import { event, ledger, money, notice, post, spend, uid } from '../helpers.js';

export function buildProduct(s, { name, type, model, price, pricing }) {
  const t = PRODUCT_BY_ID[type];
  const m = s.models.find(x => x.id === model && ['ready', 'released'].includes(x.status));
  const label = String(name || '').trim().slice(0, 40);
  if (!t || !m || !label) return notice(s, 'Choose a product category, a ready model and a name.', true);
  const modelChoice = PRICING_BY_ID[pricing] || PRICING_BY_ID[t.pricing];
  const value = Number(price);
  if (!Number.isFinite(value) || value < 0 || value > 1000) return notice(s, 'Set a monthly price between $0 and $1000.', true);
  if (modelChoice.requires) {
    for (const [dept, minimum] of Object.entries(modelChoice.requires)) {
      if (departmentPower(s, dept) < minimum) return notice(s, `${modelChoice.name} pricing needs a stronger ${dept} department (${Math.round(minimum * 100)}+ capability).`, true);
    }
  }
  const cost = Math.round(t.buildCost * (modelChoice.id === 'enterprise' ? 1.25 : 1));
  if (spend(s, cost, `Build ${label}`, 'Product')) return s;
  s.products.push({
    id: uid(s, 'product'), name: label, type: t.id, model: m.id, price: modelChoice.adFloor ? 0 : value,
    pricing: modelChoice.id, status: 'building', progress: 0, buildDays: t.days * (modelChoice.id === 'enterprise' ? 1.4 : 1),
    customers: 0, quality: modelFit(s, m, t.id), satisfaction: 70, totalRevenue: 0, age: 0, launchedDay: null, campaign: null,
  });
  return notice(s, `${label} is in development. Roughly ${Math.round(t.days * (modelChoice.id === 'enterprise' ? 1.4 : 1))} days at current staffing.`);
}

export function launchProduct(s, id) {
  const p = s.products.find(x => x.id === id && x.status === 'ready');
  if (!p) return notice(s, 'That product is not ready to launch.', true);
  const t = PRODUCT_BY_ID[p.type];
  const model = s.models.find(m => m.id === p.model);
  const channel = model?.channel ? RELEASE_CHANNELS.find(c => c.id === model.channel) : RELEASE_CHANNELS[0];
  p.status = 'live'; p.age = 0; p.launchedDay = s.day;
  p.customers = Math.round(80 + t.audience / 1800 * (channel?.adoption || 1));
  const overshoot = p.quality < industryBenchmark(s) - 10;
  s.reputation = clamp(s.reputation + (overshoot ? -5 : p.quality > 45 ? 3 : -2), 0, 100);
  s.milestones.released = true;
  event(s, `${p.name} is live`, `${pricingOf(p).name} at ${p.pricing === 'advertising' ? 'free with ads' : money(p.price * pricingOf(p).arpu) + '/month'}. ${p.customers} initial users. ${overshoot ? 'The benchmark says this is late — expect churn.' : ''}`, 'product', overshoot ? 'bad' : 'good');
  post(s, s.name, '@company', 'AI company', `Introducing ${p.name}. ${t.description} ${p.pricing === 'advertising' ? 'Free, ad-supported.' : `From ${money(p.price)}/month.`}`, '#c6dda9');
  return notice(s, 'You are live. Watch adoption, satisfaction and inference cost.');
}

export function setPricing(s, { id, price, model }) {
  const p = s.products.find(x => x.id === id);
  if (!p) return notice(s, 'Product not found.', true);
  const choice = PRICING_BY_ID[model] || pricingOf(p);
  const value = Number(price);
  if (choice.requires) {
    for (const [dept, minimum] of Object.entries(choice.requires)) {
      if (departmentPower(s, dept) < minimum) return notice(s, `${choice.name} requires ${dept} capability of ${Math.round(minimum * 100)} or more.`, true);
    }
  }
  if (!Number.isFinite(value) || value < 0 || value > 1000) return notice(s, 'Choose a monthly price between $0 and $1000.', true);
  p.pricing = choice.id;
  p.price = choice.adFloor ? 0 : value;
  const unit = p.pricing === 'advertising' ? 'free with advertising' : `${money(value * choice.arpu)} per customer per month`;
  const subsidised = p.pricing !== 'advertising' && value * choice.arpu < 8 && p.customers > 200;
  if (subsidised) event(s, `${p.name} is loss-leading`, `Revenue per customer (${unit}) sits below inference cost. Deliberate, or expensive by accident.`, 'product', 'bad');
  return notice(s, `${p.name} is now ${choice.name.toLowerCase()} · ${unit}.`);
}

export function runCampaign(s, { id, amount }) {
  const p = s.products.find(x => x.id === id && x.status === 'live');
  const value = Number(amount);
  if (!p) return notice(s, 'Pick a live product to market.', true);
  if (!Number.isFinite(value) || value < 5000 || value > 2000000) return notice(s, 'Campaign budgets run from $5K to $2M.', true);
  if (spend(s, value, `Campaign: ${p.name}`, 'Marketing')) return s;
  p.campaign = { until: s.day + 30, boost: clamp(Math.sqrt(value / 40000) * 0.35, 0.1, 1.6), spent: value };
  s.stats.campaigns += 1;
  return notice(s, `Campaign launched for ${p.name}. Acquisition boost ${Math.round(p.campaign.boost * 100)}% for 30 days.`);
}
const p_status = p => p && p.status === 'live';

/** Move a product onto a stronger model — the answer to obsolescence. */
export function refreshProduct(s, { id, model }) {
  const p = s.products.find(x => x.id === id && x.status === 'live');
  const m = s.models.find(x => x.id === model && ['ready', 'released'].includes(x.status));
  if (!p || !m) return notice(s, 'Choose a live product and a ready model.', true);
  const cost = Math.round(PRODUCT_BY_ID[p.type].buildCost * 0.45);
  if (spend(s, cost, `Rebase ${p.name} on ${m.name}`, 'Product')) return s;
  p.model = m.id; p.age = Math.round(p.age * 0.4);
  p.quality = Math.round(clamp(p.quality + (modelFit(s, m, p.type) - p.quality) * 0.85, 1, 99));
  p.satisfaction = clamp(p.satisfaction + 6, 0, 100);
  event(s, `${p.name} rebuilt on ${m.name}`, `Quality is now ${p.quality} against a benchmark of ${industryBenchmark(s)}.`, 'product', 'good');
  return notice(s, `${p.name} now runs on ${m.name}.`);
}

export function retireProduct(s, id) {
  const p = s.products.find(x => x.id === id);
  if (!p) return s;
  p.status = 'retired'; p.customers = 0;
  event(s, `${p.name} retired`, 'Subscriptions ended. The team and the learning stay with the company.', 'product', 'neutral');
  return notice(s, 'Product retired.');
}

export function tickProducts(s) {
  const m = modifiers(s);
  const benchmark = industryBenchmark(s);
  for (const p of s.products) {
    if (p.status === 'building') {
      p.progress = Math.min(100, p.progress + (100 / p.buildDays) * m.productSpeed);
      if (p.progress >= 100) { p.status = 'ready'; event(s, `${p.name} is ready to launch`, 'Internal checks passed. Set pricing and release it from Products.', 'product', 'good'); }
      continue;
    }
    if (p.status !== 'live') continue;
    const t = PRODUCT_BY_ID[p.type];
    const pricing = pricingOf(p);
    const model = s.models.find(x => x.id === p.model);
    p.age += 1;
    if (p.campaign && s.day > p.campaign.until) p.campaign = null;

    // Quality tracks the underlying model, eroded by age and by the industry moving on.
    const fit = model ? modelFit(s, model, p.type) : 20;
    const target = clamp(fit * m.usability - Math.max(0, benchmark - fit) * 0.35 - Math.min(18, p.age / 55), 1, 99);
    p.quality = Math.round(clamp(p.quality + (target - p.quality) * 0.05, 1, 99));

    const demand = s.economy.demand[t.segment] ?? 1;
    const priceFit = clamp((t.basePrice * 1.55) / Math.max(3, p.price || t.basePrice * 0.55), 0.1, 2.4);
    const qualityFactor = clamp(p.quality / 60, 0.25, 1.9);
    const reputationFactor = 0.62 + s.reputation / 125;
    const marketingFactor = (0.72 + Math.min(1.3, Math.sqrt(Math.max(0, s.marketing) / 22000) * 0.62)) * m.marketing;
    const segmentPressure = 1 + s.rivals.reduce((a, r) => a + r.products.filter(x => PRODUCT_BY_ID[x.type]?.segment === t.segment).reduce((b, x) => b + x.customers, 0), 0) / (t.audience * 0.9);
    const campaign = p.campaign ? 1 + p.campaign.boost : 1;
    const room = clamp(1 - p.customers / (t.audience * 0.8), 0, 1);
    // Adoption is a word-of-mouth curve: a base trickle plus growth proportional to
    // the existing install base, both damped as the segment saturates.
    const growth = (t.audience / 2400 + p.customers * 0.022) * qualityFactor * priceFit * reputationFactor
      * marketingFactor * pricing.adoption * demand * campaign * m.sales / segmentPressure
      * (0.35 + room) * (0.85 + random(s) * 0.3);

    const dissatisfaction = Math.max(0, (58 - p.satisfaction) / 58) * 0.02;
    const overpriced = Math.max(0, p.price / t.basePrice - 1.3) * 0.012;
    const weak = Math.max(0, benchmark - p.quality) / 100 * 0.03;
    const churn = p.customers * clamp(0.004 + overpriced + weak + dissatisfaction + (pricing.churn - 1) * 0.01, 0.002, 0.09) * m.churn * pricing.churn;

    p.customers = Math.max(0, Math.min(t.audience * 0.8, p.customers + growth - churn));
    const revenue = productRevenue(s, p);
    const cost = productInference(s, p);
    p.totalRevenue += revenue;
    p.margin = revenue - cost;
    p.satisfaction = Math.round(clamp(48 + p.quality * 0.42 - (p.price / t.basePrice) * 9 + pricing.satisfaction + departmentPower(s, 'Product') * 10 + (p.campaign ? 2 : 0) - weak * 60, 0, 100));

    if (p.age > 120 && p.customers < 200 && chance(s, 0.01)) {
      p.status = 'obsolete'; p.customers = 0;
      event(s, `${p.name} has been left behind`, 'Adoption collapsed to nothing. The market stopped caring about this category, or about your version of it.', 'product', 'bad');
    }
  }
  return s;
}

/** Products currently losing money on every customer (subsidy detection). */
export const subsidisedProducts = s => activeProducts(s).filter(p => productRevenue(s, p) < productInference(s, p) && p.customers > 0);
