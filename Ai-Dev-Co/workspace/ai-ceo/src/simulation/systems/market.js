// Competitor manager (GDD §12). Rivals run their own economy: pricing, releases,
// hiring, acquisitions, crises and hidden AGI programmes, none of it waiting for you.
import { PRODUCT_BY_ID, RIVAL_TEMPLATES, TUNING } from '../content.js';
import { clamp } from '../format.js';
import { chance, noise, pick, random } from '../rng.js';
import { bestModelScore, frontierQuality, marketCustomers, modifiers, rivalValuation } from '../selectors.js';
import { event, money, post, uid } from '../helpers.js';

export function buildRivals(s) {
  return RIVAL_TEMPLATES.map(t => ({
    ...structuredClone(t),
    customers: Math.round(t.customers * (0.8 + random(s) * 0.5)),
    quality: Math.round(t.quality * (0.92 + random(s) * 0.16)),
    agi: Math.round(6 + random(s) * 14), agiSeen: 0, intel: 0, stock: t.public ? t.stock : 0, shares: 0,
    valuation: 0, momentum: 1, nextRelease: Math.round(40 + random(s) * 40),
    nextMove: Math.round(12 + random(s) * 22), mood: 'building',
    products: t.categories.map(id => ({ type: id, customers: Math.round(t.customers / t.categories.length), price: t.price, day: 0 })),
  }));
  for (const r of out) r.agiSeen = Math.round(clamp(r.agi + noise(s, 9), 0, 100));
  return out;
}

export function tickRivals(s) {
  const m = modifiers(s);
  const scenario = s.scenarioTempo || 1;
  for (const r of s.rivals) {
    // Capability crawl, punctuated by releases.
    r.quality = clamp(r.quality + 0.014 + r.aggression * 0.008 * scenario + noise(s, 0.05), 8, 96);

    // Demand: they win customers where they are cheaper or better than you, and
    // saturate inside the segments they actually serve.
    const yourQuality = bestModelScore(s);
    const audience = Math.max(30000, r.products.reduce((a, x) => a + (PRODUCT_BY_ID[x.type]?.audience || 20000), 0) * 0.75);
    const pull = clamp((r.quality / 55) * (20 / Math.max(4, r.price)) * 0.85, 0.1, 2.2);
    const room = clamp(1 - r.customers / audience, 0, 1);
    const contested = clamp(1 - marketCustomers(s) / (r.customers + marketCustomers(s) + 6000) * 0.4, 0.6, 1);
    r.customers = Math.max(400, r.customers * (1 - 0.0016 - Math.max(0, yourQuality - r.quality) / 5000) + (r.customers * 0.006 + 45) * pull * room * contested * (s.economy.demand[r.products[0]?.type ? PRODUCT_BY_ID[r.products[0].type].segment : 'consumer'] || 1));
    for (const product of r.products) product.customers = Math.round(r.customers / r.products.length);

    // Business housekeeping.
    const income = r.customers * r.price / 30;
    const outgo = r.customers * 0.006 + 900 + r.aggression * 900 + r.quality * 30;
    r.cash += income - outgo;
    if (r.cash < 250000 && chance(s, 0.02)) raiseCapital(s, r);
    if (r.public) {
      r.valuation = rivalValuation(r);
      const earnings = income * 30;
      r.stock = Math.max(1, r.stock * (1 + noise(s, 0.012) + (earnings - outgo * 30) / Math.max(1, r.valuation) * 3) * (1 + (s.economy.marketIndex - 100) / 6000 - (s.economy.recession ? 0.002 : 0)));
    }

    // Every few weeks a rival does something newsworthy.
    if (s.day >= r.nextMove) {
      r.nextMove = s.day + 18 + Math.floor(random(s) * 26);
      rivalAction(s, r);
    }
    if (s.day >= r.nextRelease) release(s, r, scenario);

    // Hidden AGI programme (§16.2). Public signals leak a rough estimate only.
    r.agi = clamp(r.agi + r.agiRate * 0.05 * scenario * s.agiTempo * (0.7 + r.quality / 90) * m.agiRate, 0, 100);
    if (chance(s, 0.02)) r.agiSeen = clamp(Math.round(r.agi + noise(s, 6)), 0, 100);
    if (!s.agiRace.winner && r.agi >= 100) rivalAchivesAGI(s, r);
  }
  return s;
}

function release(s, r, scenario) {
  r.quality = clamp(r.quality + 2.5 + random(s) * 3 + scenario * 0.5, 8, 96);
  r.nextRelease = s.day + 34 + Math.floor(random(s) * 46 * (2 - scenario));
  const category = pick(s, Object.keys(PRODUCT_BY_ID).filter(id => !r.products.some(p => p.type === id)));
  if (category) r.products.push({ type: category, customers: 0, price: PRODUCT_BY_ID[category].basePrice, day: s.day });
  r.customers += Math.round(700 + random(s) * 1500);
  event(s, `${r.name} ships a major release`, `Public benchmark capability is around ${Math.round(r.quality)}. ${category ? `${PRODUCT_BY_ID[category].name} enters their catalogue.` : ''} Expect pressure on your ${PRODUCT_BY_ID[r.products[0]?.type || 'chatbot']?.segment || 'consumer'} demand.`, 'rival', 'bad');
  post(s, r.name, `@${r.id}`, 'AI company', `The next generation of ${r.name} is live. Better reasoning, lower latency, same price.`, r.color);
}

function rivalAction(s, r) {
  const roll = random(s);
  if (roll < 0.28 && r.cash > 400000) {
    const target = s.startups.find(st => !st.acquired && !st.failed && st.valuation < r.cash * 0.5);
    if (target) {
      const price = Math.round(target.valuation * 1.35);
      const premium = Math.round((target.stake ? target.valuation * target.stake / 100 * 1.1 : 0));
      if (target.stake) { s.cash += premium; event(s, `${r.name} buys out your stake in ${target.name}`, `You received ${money(premium)} — a 10% premium on today's value.`, 'investment', 'neutral'); }
      else event(s, `${r.name} acquires ${target.name}`, `Reported price ${money(price)}. Their capability and catalogue just grew.`, 'rival', 'bad');
      target.failed = true; target.exitTo = r.id; target.exitPrice = price;
      r.quality = clamp(r.quality + 3, 8, 98); r.cash -= price * 0.15;
      return;
    }
  }
  if (roll < 0.5) {
    const cut = r.price > 5 ? Math.max(4, Math.round(r.price * 0.8)) : r.price;
    if (cut !== r.price) {
      r.price = cut; r.customers += Math.round(r.customers * 0.04);
      event(s, `${r.name} cuts prices`, `Their subscription now sits at ${money(cut)} per month. Price-sensitive segments will notice before you do.`, 'rival', 'bad');
    }
    return;
  }
  if (roll < 0.66) {
    r.reputation = clamp(r.reputation + 3, 5, 98);
    post(s, r.name, `@${r.id}`, 'AI company', pick(s, ['Our evaluation suite is public now. Compare us.', 'New paper on planning and long-horizon tasks. We think it matters.', 'Hiring across research and infrastructure. Come find us.']), r.color);
    return;
  }
  if (roll < 0.8 && r.cash > 1200000) {
    r.cash -= 600000; r.quality = clamp(r.quality + 1.5, 8, 98);
    event(s, `${r.name} expands compute`, 'A new cluster commitment was announced. Their frontier pace will rise.', 'rival', 'neutral');
    return;
  }
  if (chance(s, 0.35)) {
    r.customers = Math.round(r.customers * 0.82); r.reputation = clamp(r.reputation - 9, 2, 98); r.mood = 'scrutiny';
    if (r.public) r.stock = Math.max(1, r.stock * 0.86);
    event(s, `Trouble at ${r.name}`, 'Reports of layoffs and a stalled deployment. Their enterprise pipeline slowed; the market noticed.', 'rival', 'good');
  }
}

function raiseCapital(s, r) {
  const amount = Math.round((r.public ? 2000000 : 900000) * (0.6 + random(s) * 1.2));
  r.cash += amount;
  if (r.public) r.stock = Math.max(1, r.stock * 0.94);
  event(s, `${r.name} raises ${money(amount)}`, 'New capital usually means new compute, and compute usually means better benchmarks.', 'rival', 'bad');
}

function rivalAchivesAGI(s, r) {
  s.agiRace.winner = r.id; s.agiRace.rivalWon = true; s.agiRace.declaredDay = s.day;
  event(s, `${r.name} declares AGI`, `Their ${money(r.valuation || rivalValuation(r))} company says the threshold is met and published evaluations to back it. You lost the technological race. The rest of the game is still yours.`, 'agi', 'bad');
  post(s, r.name, `@${r.id}`, 'AI company', 'We believe our system meets the AGI criteria we set out publicly. Evaluations, weights and caveats are online.', r.color);
}
