// Event manager (GDD §13 + §19.3). A weighted, condition-gated catalogue produces
// blocking decisions; the social feed and product incidents are generated from state.
import { EVENT_TEMPLATES, INCIDENT_TYPES, POST_TEMPLATES, SOCIAL_VOICES } from '../content.js';
import { clamp } from '../format.js';
import { chance, intBetween, pick, random, weighted } from '../rng.js';
import { activeProducts, departmentPower, marketCustomers, modifiers } from '../selectors.js';
import { ask, event, fill, ledger, money, notice, post, uid } from '../helpers.js';
import { poachTarget, resign } from './employees.js';

export const DEFAULT_FLAGS = { regulation: 0, automationDefence: 0, enterprisePush: 0, reskilling: 0, momentum: 0, subsidyWar: 0 };

/** Hourly heartbeat for the feed and office flavour (§3.1 — social moves by the hour). */
export function tickHour(s) {
  if (s.hour === 9 || s.hour === 13 || s.hour === 18) {
    if (chance(s, 0.55)) generatePost(s);
  }
  if (chance(s, 0.06)) s.flavour = pick(s, ['A cluster job finished early and nobody complained.', 'The roadmap document has three new comments.', 'Someone shipped a fix at 02:00 and told nobody.', 'Support closed a strange ticket.', 'An intern asked what the strategy means this quarter.']);
}

function generatePost(s) {
  const voice = pick(s, SOCIAL_VOICES);
  const handle = pick(s, voice.handles);
  const author = handle.replace('@', '').replace(/(^\w)/, c => c.toUpperCase());
  const pool = [];
  if (s.events.some(e => e.type === 'rival' && s.day - e.day < 4)) pool.push('rival');
  if (activeProducts(s).length && chance(s, 0.4)) pool.push('launch', 'praise');
  if (s.economy.unemployment > 9) pool.push('economy', 'economy');
  if (s.stats.incidents > 0 && chance(s, 0.5)) pool.push('controversy');
  if (s.models.some(m => m.status === 'released' && s.day - (m.releasedDay || 0) < 8)) pool.push('model');
  if (!pool.length) pool.push('economy', 'praise');
  const topic = pick(s, pool);
  const template = pick(s, POST_TEMPLATES[topic]);
  const product = pick(s, activeProducts(s).concat([{ name: 'your product', price: 20 }])) || { name: 'the product', price: 20 };
  const model = pick(s, s.models.filter(m => m.released)) || s.models[s.models.length - 1] || { name: 'Atlas', capabilities: {} };
  const text = fill(template, {
    company: s.name, product: product.name, price: product.price, model: model.name,
    score: Math.round(Object.values(model.capabilities || {}).reduce((a, b) => a + b, 0) / 13),
    reliability: model.capabilities?.reliability || 30,
    rival: pick(s, s.rivals).name, field: pick(s, ['reasoning', 'memory', 'agentic systems', 'efficiency', 'safety']),
    industry: pick(s, ['customer service', 'software', 'administration', 'finance']),
  });
  post(s, author, handle, voice.role, text, voice.color);
}

/** Daily roll on the catalogue. Blocking decisions pause the simulation (§3.2). */
export function tickEvents(s) {
  if (s.pendingEvent || s.outcome) return s;
  for (const template of EVENT_TEMPLATES) {
    const last = s.cooldowns[template.id] ?? -999;
    if (s.day - last < (template.cooldown || 40)) continue;
    if (template.requires && !condition(s, template.requires)) continue;
    if (!chance(s, (template.weight || 1) / 220)) continue;
    s.cooldowns[template.id] = s.day;
    return openEvent(s, template);
  }
  return s;
}

function condition(s, key) {
  switch (key) {
    case 'poachable': return s.rivals.some(r => r.cash > 400000) && poachTarget(s) !== null;
    case 'rivalPressure': return activeProducts(s).some(p => s.rivals.some(r => r.price < p.price * 0.7));
    case 'bubble': return s.economy.bubble > 0.25;
    case 'displacement': return s.economy.unemployment > 9.5;
    case 'visible': return marketCustomers(s) > 12000 || s.economy.automation > 22;
    case 'researched': return s.stats.researchDone > 0;
    case 'products': return activeProducts(s).length > 0;
    default: return true;
  }
}

function openEvent(s, template) {
  const target = condition(s, 'poachable') ? poachTarget(s) : null;
  const rival = pick(s, s.rivals.filter(r => r.cash > 200000)) || s.rivals[0];
  const values = {
    rival: rival.name, employee: target?.employee?.name || 'an engineer',
    department: target?.employee?.department || 'Research', cost: money(target?.counter || 14000),
  };
  const options = template.options.map(o => ({ ...o, label: fill(o.label, values), detail: fill(o.detail, values) }));
  const opened = ask(s, {
    type: template.type, title: fill(template.title, values), text: fill(template.text, values), options,
    context: target ? { employeeId: target.employee.id, offer: target.offer, counter: target.counter, rival: rival.id } : { rival: rival.id },
  });
  if (opened) event(s, 'A decision needs you', fill(template.title, values), template.type, 'neutral');
  return s;
}

/* ─────────────────────────── incidents (§10.5 rushed releases) ─────────────────────────── */

export function tickIncidents(s) {
  const m = modifiers(s);
  for (const p of activeProducts(s)) {
    const model = s.models.find(x => x.id === p.model);
    if (!model) continue;
    const risk = (clamp((model.risk ?? 40) / 95, 0, 1) * (p.customers / 80000) + Math.min(0.05, p.customers / 3000000)) * (1 - clamp(s.flags.regulation, 0, 1) * 0.3) * m.risk;
    if (!chance(s, risk * 0.05)) continue;
    const incident = pick(s, INCIDENT_TYPES);
    const legal = departmentPower(s, 'Legal');
    const cost = Math.round(incident.cost * (1 - legal * 0.4));
    const reputation = Math.round(incident.reputation * (1 - legal * 0.45) * (incident.severity > 1 ? 1.1 : 1));
    s.cash -= cost; s.stats.incidents += 1;
    s.reputation = clamp(s.reputation + reputation, 0, 100);
    s.confidence = clamp(s.confidence - Math.abs(reputation) / 4, 0, 100);
    p.customers = Math.max(0, Math.round(p.customers * (1 - incident.churn)));
    p.satisfaction = clamp(p.satisfaction - 12, 0, 100);
    ledger(s, incident.title, -cost, 'Incident');
    event(s, incident.title, `${p.name} · ${money(cost)} in remediation, reputation ${reputation}. ${incident.severity > 1 ? 'Regulators are asking questions.' : 'Your reliability research would have helped here.'}`, 'social', 'bad');
    post(s, 'Ops manager', '@opsmanager', 'Customer', incident.id === 'outage' ? `${p.name} was down for three hours. We lost a day of work.` : `${p.name} got something very wrong and it was very confident about it.`, '#d8b2bb');
    if (incident.severity > 1.1 && !s.pendingEvent) {
      ask(s, {
        type: 'incident', title: incident.title, text: `${p.name} hit a ${incident.id} incident. Your counsel and your growth lead disagree about what to say.`,
        options: [
          { id: 'own', label: 'Own it publicly and immediately', detail: 'Reputation +7 if Legal is staffed, otherwise +2. Costs trust with the board.', effect: 'ownIncident' },
          { id: 'patch', label: 'Fix quietly, say nothing', detail: 'No cost today. Reputation −4 and a higher chance of the same incident later.', effect: 'hideIncident' },
        ],
      });
    }
  }
  return s;
}

/* ─────────────────────────── resolution (§2 every action has a cost) ─────────────────────────── */

export function resolveEvent(s, id) {
  const pending = s.pendingEvent;
  if (!pending) return s;
  const option = pending.options.find(o => o.id === id);
  if (!option) return notice(s, 'That option is no longer available.', true);
  const m = modifiers(s);
  const context = pending.context || {};
  const employee = context.employeeId ? s.employees.find(e => e.id === context.employeeId) : null;
  const apply = {
    explore: () => {
      if (s.cash < 8000) return notice(s, 'You cannot afford exploration time right now.', true);
      s.cash -= 8000; ledger(s, 'Team exploration time', -8000, 'Research');
      s.knowledge.reasoning = clamp((s.knowledge.reasoning || 0) + 4, 0, 100);
      s.employees.forEach(e => { e.morale = clamp(e.morale + 8, 3, 100); });
      return notice(s, 'Exploration funded. The team noticed, and the notebook grew.');
    },
    ignoreTalent: () => { s.employees.forEach(e => { e.morale = clamp(e.morale - 4, 3, 100); }); return notice(s, 'The roadmap holds. The mood does not.'); },
    transparent: () => { s.reputation = clamp(s.reputation + 6, 0, 100); s.rivals.forEach(r => { r.quality = clamp(r.quality + 1, 0, 98); }); return notice(s, 'You published the evaluations. Trust up, edge thinner.'); },
    hype: () => { s.reputation = clamp(s.reputation - 3, 0, 100); return notice(s, 'The statement was polished. Nobody learned anything.'); },
    counterOffer: () => {
      if (!employee) return notice(s, 'That person has already gone.', true);
      const delta = Math.max(0, context.counter - employee.salary);
      const bonus = Math.round(delta * 2);
      if (bonus > 0 && s.cash < bonus) return notice(s, `The retention bonus costs ${money(bonus)} and you cannot cover it.`, true);
      if (bonus > 0) { s.cash -= bonus; ledger(s, `Retention bonus for ${employee.name}`, -bonus, 'Payroll'); }
      employee.salary = context.counter; employee.morale = clamp(employee.morale + 14, 3, 100); employee.ambition = clamp(employee.ambition - 10, 10, 100);
      return notice(s, `${employee.name} stays at ${money(context.counter)} per month.`);
    },
    loseEmployee: () => {
      if (!employee) return notice(s, 'They had already left.', true);
      s.stats.poached += 1; resign(s, employee, `left for ${s.rivals.find(r => r.id === context.rival)?.name || 'a competitor'}`);
      s.employees.forEach(e => { if (e.department === employee.department) e.morale = clamp(e.morale - 6, 3, 100); });
      return notice(s, 'They took the job. Word travels.');
    },
    talkEmployee: () => {
      if (!employee) return notice(s, 'They had already left.', true);
      const keep = chance(s, clamp(0.35 + m.power.People * 0.5 + employee.morale / 260, 0.1, 0.92));
      if (keep) { employee.morale = clamp(employee.morale + 6, 3, 100); return notice(s, `${employee.name} decided to stay — for now.`); }
      s.stats.poached += 1; resign(s, employee, 'left after the conversation');
      return notice(s, 'The conversation was honest and insufficient.');
    },
    priceMatch: () => {
      const products = activeProducts(s);
      if (!products.length) return notice(s, 'Nothing to reprice — you have no live product.', true);
      const cheapest = Math.min(...s.rivals.map(r => r.price));
      const product = [...products].sort((a, b) => b.customers - a.customers)[0];
      product.price = Math.max(1, Math.round(cheapest * 0.9));
      product.subsidised = true; s.flags.subsidyWar = 60;
      event(s, `${product.name} repriced to ${money(product.price)}`, 'You are now deliberately loss-leading in a price war. Board and runway will feel it.', 'product', 'bad');
      return notice(s, 'Price matched. Margins will pay for it.');
    },
    priceHold: () => { s.reputation = clamp(s.reputation + 3, 0, 100); activeProducts(s).forEach(p => { p.satisfaction = clamp(p.satisfaction + 2, 0, 100); }); return notice(s, 'You held price. Some customers left, more respected you.'); },
    pricePremium: () => {
      s.marketing += 4000; s.flags.enterprisePush = 90;
      return notice(s, 'Marketing +$4K/month and an upmarket shift for 90 days.');
    },
    bubbleRaise: () => {
      const amount = Math.round(s.valuation * 0.12 * (1 + s.economy.bubble));
      s.cash += amount; ledger(s, 'Froth financing', amount, 'Funding'); s.ownership = clamp(s.ownership - 6, 5, 100);
      event(s, 'You raised into the froth', `${money(amount)} came in at a stretched valuation. Ownership −6%. If the market corrects, the expectations will not.`, 'finance', 'neutral');
      return notice(s, `Raised ${money(amount)} while sentiment was high.`);
    },
    bubbleBuild: () => { s.reputation = clamp(s.reputation + 2, 0, 100); s.flags.momentum = 60; return notice(s, 'You ignored the market and built. The research crowd noticed.'); },
    reskilling: () => {
      if (s.cash < 120000) return notice(s, 'The programme costs $120K. You do not have it.', true);
      s.cash -= 120000; ledger(s, 'Reskilling programme', -120000, 'Operations');
      s.reputation = clamp(s.reputation + 8, 0, 100); s.economy.instability = clamp(s.economy.instability - 6, 0, 100); s.flags.reskilling = 180;
      return notice(s, 'Programme announced. Reputation +8 and less regulatory heat.');
    },
    defendAutomation: () => { s.reputation = clamp(s.reputation - 5, 0, 100); s.economy.demand.enterprise = clamp(s.economy.demand.enterprise + 0.05, 0.5, 1.6); s.flags.automationDefence = 120; return notice(s, 'You defended automation openly. Your base cheered; the headlines did not.'); },
    silentAutomation: () => { s.economy.instability = clamp(s.economy.instability + 2, 0, 100); return notice(s, 'Silence. The story runs anyway.'); },
    comply: () => {
      if (s.cash < 90000) return notice(s, 'Compliance costs $90K. You cannot dodge the bill by ignoring it.', true);
      s.cash -= 90000; ledger(s, 'Compliance programme', -90000, 'Legal'); s.reputation = clamp(s.reputation + 5, 0, 100); s.flags.regulation = 1;
      return notice(s, 'You complied and published the safety work. Incidents will hurt less.');
    },
    contest: () => {
      if (s.cash < 45000) return notice(s, 'Legal action costs $45K.', true);
      s.cash -= 45000; ledger(s, 'Regulatory contest', -60000, 'Legal'); s.reputation = clamp(s.reputation - 3, 0, 100); s.flags.regulation = -0.5;
      return notice(s, 'You contested the scope. Cheaper today, more exposed later.');
    },
    coalition: () => {
      if (s.cash < 40000) return notice(s, 'Organising an industry response costs $40K.', true);
      s.cash -= 40000; ledger(s, 'Industry coalition', -40000, 'Legal'); s.flags.regulation = -0.25; s.rivals.forEach(r => { r.reputation = clamp(r.reputation + 2, 0, 98); });
      return notice(s, 'The coalition slowed the rules. Everyone, including you, benefited.');
    },
    doubleDown: () => {
      if (s.cash < 70000) return notice(s, 'Doubling down costs $70K.', true);
      s.cash -= 70000; ledger(s, 'Additional compute for the anomaly', -70000, 'Research');
      const real = chance(s, 0.55 + departmentPower(s, 'Research') * 0.35);
      const field = pick(s, Object.keys(s.knowledge));
      const gain = real ? 12 + Math.round(random(s) * 8) : 3;
      s.knowledge[field] = clamp(s.knowledge[field] + gain, 0, 100);
      if (real) { s.stats.breakthroughs += 1; event(s, 'It was real', `The anomaly replicated. ${field} knowledge +${gain}. This is why you fund weird results.`, 'research', 'good'); }
      return notice(s, real ? `It replicated. ${field} +${gain}.` : `It did not replicate. ${field} +${gain}, and a lesson.`);
    },
    document: () => { const field = pick(s, Object.keys(s.knowledge)); s.knowledge[field] = clamp(s.knowledge[field] + 4, 0, 100); return notice(s, `Documented. ${field} +4.`); },
    publishFinding: () => { const field = pick(s, Object.keys(s.knowledge)); s.knowledge[field] = clamp(s.knowledge[field] + 6, 0, 100); s.reputation = clamp(s.reputation + 7, 0, 100); s.rivals.forEach(r => { r.quality = clamp(r.quality + 2, 0, 98); }); return notice(s, `Published. Reputation +7, ${field} +6, rivals learned too.`); },
    deliver: () => { const gain = pending.results?.every(r => r.met) ? 8 : 4; s.confidence = clamp(s.confidence + gain, 0, 100); return notice(s, `Straight reporting. Confidence +${gain}.`); },
    vision: () => {
      s.board.directors.forEach(d => { if (['technology', 'aggressive'].includes(d.id)) d.confidence = clamp(d.confidence + 6, 0, 100); if (d.id === 'conservative') d.confidence = clamp(d.confidence - 5, 0, 100); });
      s.confidence = clamp(s.confidence + 1, 0, 100); return notice(s, 'The frontier story landed with half the table.');
    },
    discipline: () => {
      s.marketing = 4000;
      s.board.directors.forEach(d => { if (['conservative', 'financial'].includes(d.id)) d.confidence = clamp(d.confidence + 8, 0, 100); if (d.id === 'aggressive') d.confidence = clamp(d.confidence - 6, 0, 100); });
      s.confidence = clamp(s.confidence + 4, 0, 100);
      return notice(s, 'Marketing cut to $4K/month. The cautious half of the board is satisfied.');
    },
    expand: () => {
      if (s.cash < 1000000) { s.confidence = clamp(s.confidence - 6, 0, 100); return notice(s, 'You asked for room to expand without the cash to prove it. −6 confidence.'); }
      s.board.directors.forEach(d => { if (['strategic', 'aggressive'].includes(d.id)) d.confidence = clamp(d.confidence + 10, 0, 100); });
      s.confidence = clamp(s.confidence + 5, 0, 100); s.flags.momentum = 120;
      return notice(s, 'The board granted room to expand. Momentum +120 days.');
    },
    fightVote: () => {
      const support = s.board.directors.filter(d => d.confidence >= 45).length;
      const win = chance(s, clamp(support / s.board.directors.length + s.ownership / 400 + marketCustomers(s) / 400000, 0.05, 0.95));
      if (win) { s.confidence = clamp(s.confidence + 18, 0, 100); s.board.warning = false; s.board.votesLost += 1; event(s, 'You survived the vote', 'The room split and stayed split, but you keep the chair. Deliver next quarter.', 'board', 'good'); return notice(s, 'You won the vote. Confidence +18.'); }
      s.outcome = { won: false, title: 'The board has made its decision.', text: 'You were removed as CEO after losing a vote of no confidence. Technology alone does not keep a job.' };
      return s;
    },
    turnaround: () => {
      s.marketing = Math.round(s.marketing * 0.6); s.hiringFreeze = s.day + 180;
      s.confidence = clamp(s.confidence + 10, 0, 100); s.board.warning = false; s.board.votesLost += 1;
      event(s, 'Turnaround plan accepted', 'Marketing down 40%, hiring frozen for two quarters, $80K of personal runway committed. You bought time.', 'board', 'neutral');
      return notice(s, 'Plan accepted. You have two quarters to prove it.');
    },
    resign: () => { s.outcome = { won: false, title: 'You resigned as CEO.', text: 'You left before the vote. The company continues without you; your run ends here.' }; return s; },
    ownIncident: () => {
      const legal = departmentPower(s, 'Legal');
      const gain = 2 + Math.round(legal * 5);
      s.reputation = clamp(s.reputation + gain, 0, 100); s.confidence = clamp(s.confidence - 2, 0, 100);
      return notice(s, `You owned the incident. Reputation +${gain}, board −2.`);
    },
    hideIncident: () => { s.reputation = clamp(s.reputation - 4, 0, 100); s.flags.regulation = Math.min(0, (s.flags.regulation || 0) - 0.3); return notice(s, 'Quiet patch. It will surface eventually.'); },
  };
  const result = (apply[option.effect] || (() => notice(s, 'Decision recorded.')))();
  if (result && result.notice && result.notice.error) return s;
  s.pendingEvent = null;
  event(s, pending.title, `Decision: ${option.label}.`, pending.type, 'neutral');
  return s;
}
