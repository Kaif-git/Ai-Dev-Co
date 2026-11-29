// Command layer. Every player action is a named command validated here, so the UI
// never mutates balances directly and every cost is explicit (GDD §22.2).
import { DEPARTMENTS, FIELDS, INFRASTRUCTURE, PRODUCT_BY_ID, SCENARIOS, TUNING } from './content.js';
import { clamp } from './format.js';
import { chance, random } from './rng.js';
import { computeUsed, departmentPower, marketRate, modifiers, officeSlots, payFairness, runway, valueCompany } from './selectors.js';
import { clone, event, ledger, money, notice, post, spend, uid } from './helpers.js';
import { advanceDay } from './systems/time.js';
import { createGame, generateCandidate } from './schema.js';
import { buildRoom, hireBlocked, releaseRoom, roomPrice } from './systems/office.js';
import { cancelProject, startProject } from './systems/research.js';
import { evaluate, releaseModel, startTraining } from './systems/models.js';
import { buildProduct, launchProduct, refreshProduct, retireProduct, runCampaign, setPricing } from './systems/products.js';
import { divest, invest, repay, borrow, goPublic, raiseRound, tradeOwnStock } from './systems/investments.js';
import { gatherIntel } from './systems/agi.js';
import { resolveEvent } from './systems/events.js';
import { resign } from './systems/employees.js';

export function applyAction(state, action) {
  const type = action?.type;
  if (!type) return state;
  if (state.outcome && !['NEW_GAME', 'LOAD', 'CONTINUE'].includes(type)) return state;
  if (state.pendingEvent && !['RESOLVE_EVENT', 'NEW_GAME', 'LOAD', 'CONTINUE'].includes(type)) {
    return withNotice(state, 'Resolve the pending decision before the company can act.', true);
  }
  const s = clone(state);
  const p = action.payload || {};
  switch (type) {
    case 'NEW_GAME': return createGame(p.name?.trim().slice(0, 40) || 'Atlas Intelligence', SCENARIOS.some(x => x.id === p.scenario) ? p.scenario : 'bootstrapped');
    case 'LOAD': return p.state;
    case 'CONTINUE': {
      s.sandbox = true; s.outcome = null;
      event(s, 'You keep going', 'The scoreboard is closed. Whatever you build from here is for the story, not the win condition.', 'company', 'neutral');
      return notice(s, 'Sandbox mode on.');
    }
    case 'ADVANCE': return advance(s, p.days || 1);

    /* ── people ── */
    case 'HIRE': return hire(s, p);
    case 'EMPLOYEE': return employee(s, p);
    case 'APPOINT_HEAD': return appointHead(s, p);
    case 'RAISE_SALARY': return raiseSalary(s, p);
    case 'TRAINING_BUDGET': {
      const amount = Number(p.amount);
      if (!Number.isFinite(amount) || amount < 0 || amount > 400000) return notice(s, 'Monthly training budget must be $0–$400K.', true);
      s.trainingBudget = amount;
      return notice(s, amount ? `${money(amount)}/month of development budget allocated.` : 'Training budget paused.');
    }

    /* ── office & infrastructure ── */
    case 'OFFICE_BUILD': {
      const error = buildRoom(s, p.kind || 'desk');
      if (error) return s;
      const room = p.kind || 'desk';
      event(s, `${room === 'desk' ? 'Workstation' : 'New space'} installed`, `The floor plan changed and so did your operating costs. Upkeep is charged daily.`, 'office', 'good');
      return notice(s, 'Built. Upkeep now applies every day.');
    }
    case 'OFFICE_SELL': {
      const error = releaseRoom(s, p.kind);
      if (error) return s;
      return notice(s, 'Space released and 40% of the build cost returned.');
    }
    case 'COMPUTE': {
      const units = clamp(Math.round(Number(p.units) || 80), 10, 400);
      const cost = p.buy ? Math.round(INFRASTRUCTURE.clusterCost * units / 80) : Math.round(INFRASTRUCTURE.cloudSetupCost * units / 80);
      if (spend(s, cost, p.buy ? `${units}-unit GPU cluster` : `Cloud capacity +${units}`, 'Infrastructure')) return s;
      s.compute += units;
      if (p.buy) s.computeOwned += units;
      return notice(s, `${units} compute units added${p.buy ? ' to owned hardware' : ' to the cloud contract'}.`);
    }

    /* ── research & models ── */
    case 'RESEARCH': return startProject(s, p);
    case 'CANCEL_RESEARCH': return cancelProject(s, p.id);
    case 'TRAIN': return startTraining(s, p);
    case 'EVALUATE': return evaluate(s, p.id);
    case 'RELEASE_MODEL': return releaseModel(s, p.id, p.channel);

    /* ── products ── */
    case 'PRODUCT': return buildProduct(s, p);
    case 'LAUNCH': return launchProduct(s, p.id);
    case 'PRICE': return setPricing(s, p);
    case 'CAMPAIGN': return runCampaign(s, p);
    case 'REFRESH_PRODUCT': return refreshProduct(s, p);
    case 'RETIRE': return retireProduct(s, p.id);

    /* ── money ── */
    case 'MARKETING': {
      const amount = Number(p.amount);
      if (!Number.isFinite(amount) || amount < 0 || amount > 4000000) return notice(s, 'Marketing must be between $0 and $4M per month.', true);
      s.marketing = amount;
      return notice(s, `Monthly marketing budget set to ${money(amount)}.`);
    }
    case 'FUNDRAISE': return raiseRound(s, p.round || 'seed');
    case 'BORROW': return borrow(s, p.facility, p.amount);
    case 'REPAY': return repay(s, p.amount);
    case 'IPO': return goPublic(s);
    case 'TRADE_OWN': return tradeOwnStock(s, p);

    /* ── portfolio ── */
    case 'INVEST': return invest(s, p);
    case 'DIVEST': return divest(s, p.id);
    case 'STOCK': return tradeStock(s, p);
    case 'INTEL': return gatherIntel(s, p.id);

    /* ── voice & decisions ── */
    case 'POST': return announcement(s, p);
    case 'RESOLVE_EVENT': return finish(resolveEvent(s, p.id));
    default: return state;
  }
}

const withNotice = (state, text, error) => { const s = clone(state); notice(s, text, error); return s; };
const finish = s => { if (s.pendingEvent === undefined) s.pendingEvent = null; valueCompany(s); return s; };

function advance(s, days) {
  let current = s;
  for (let i = 0; i < days; i++) {
    const next = advanceDay(current);
    if (next === current) break;      // blocked by a decision or an ending
    current = next;
    if (current.pendingEvent || current.outcome) break;
  }
  return current;
}

/* ─────────────────────────── implementations ─────────────────────────── */

function hire(s, p) {
  const c = s.candidates.find(x => x.id === p.id);
  if (!c) return notice(s, 'This candidate is no longer available.', true);
  if (s.day < s.hiringFreeze) return notice(s, `Hiring is frozen by the turnaround plan until day ${s.hiringFreeze}.`, true);
  if (s.employees.length >= officeSlots(s)) return notice(s, `No free desks. Office capacity is ${officeSlots(s)} — build workstations first.`, true);
  const fee = Math.round(c.fee * modifiers(s).hiringFee);
  if (spend(s, fee, `Recruiting ${c.name}`, 'Recruiting')) return s;
  s.employees.push({ ...structuredClone(c), id: uid(s, 'employee'), morale: 85, tenure: 0, head: false, training: 0 });
  s.candidates = s.candidates.filter(x => x.id !== c.id);
  if (s.candidates.length < 4) s.candidates.push(generateCandidate(s));
  s.milestones.hired = true; s.stats.hires += 1;
  event(s, `Welcome aboard, ${c.name.split(' ')[0]}`, `${c.role} joined ${c.department} at ${money(c.salary)} per month.`, 'people', 'good');
  return notice(s, `${c.name} joined your team.`);
}

function employee(s, p) {
  const e = s.employees.find(x => x.id === p.id);
  if (!e) return s;
  if (p.fire) {
    if (s.employees.length <= 1) return notice(s, 'Keep at least one employee.', true);
    const severance = Math.round(e.salary * (TUNING.severanceMonths || 0.5));
    if (spend(s, severance, `Severance for ${e.name}`, 'Payroll')) return s;
    if (e.head) e.head = false;
    s.employees = s.employees.filter(x => x.id !== e.id);
    s.research.forEach(r => { r.team = r.team.filter(id => id !== e.id); });
    s.employees.forEach(x => { x.morale = clamp(x.morale - 4, 3, 100); });
    s.stats.fires += 1;
    return notice(s, `${e.name} left with ${money(severance)} in severance. The office feels different.`);
  }
  if (p.department && DEPARTMENTS.includes(p.department)) {
    e.department = p.department; e.morale = clamp(e.morale + 2, 3, 100);
    return notice(s, `${e.name} moved to ${p.department}.`);
  }
  if (p.promote) {
    const cost = Math.round(e.salary * 0.15);
    if (spend(s, cost, `Promotion for ${e.name}`, 'Payroll')) return s;
    e.salary = Math.round(e.salary * 1.15); e.skill = clamp(e.skill + 5, 1, 99);
    e.leadership = clamp((e.leadership || 50) + 4, 1, 99); e.morale = clamp(e.morale + 12, 3, 100);
    e.role = `Senior ${String(e.role).replace(/^Senior /, '')}`;
    return notice(s, `${e.name} promoted. Salary now ${money(e.salary)}/month.`);
  }
  if (p.train) {
    if (spend(s, 4000, `Training for ${e.name}`, 'Training')) return s;
    e.skill = clamp(e.skill + 4, 1, 99); e.morale = clamp(e.morale + 5, 3, 100); e.training = (e.training || 0) + 4;
    return notice(s, `${e.name} completed a training block. Skill +4.`);
  }
  return notice(s, 'Team updated.');
}

function appointHead(s, p) {
  const e = s.employees.find(x => x.id === p.id);
  if (!e) return s;
  if (e.head) { e.head = false; return notice(s, `${e.name} stepped down as ${e.department} head.`); }
  const current = s.employees.find(x => x.head && x.department === e.department);
  if (current) current.head = false;
  e.head = true; e.morale = clamp(e.morale + 8, 3, 100);
  if (current) current.morale = clamp(current.morale - 6, 3, 100);
  event(s, `${e.name} appointed ${e.department} head`, `Leadership ${e.leadership}. Wider spans of control are now affordable.`, 'people', 'good');
  return notice(s, `${e.name} now leads ${e.department}.`);
}

function raiseSalary(s, p) {
  const e = s.employees.find(x => x.id === p.id);
  if (!e) return s;
  const amount = Number(p.amount);
  if (!Number.isFinite(amount) || amount <= 0) return notice(s, 'Enter a positive raise amount.', true);
  e.salary = Math.round(e.salary + amount);
  e.morale = clamp(e.morale + clamp(amount / e.salary * 90, 1, 16), 3, 100);
  const fair = payFairness(e);
  return notice(s, `${e.name} now earns ${money(e.salary)}/month — ${Math.round(fair * 100)}% of market rate.`);
}

function tradeStock(s, p) {
  const r = s.rivals.find(x => x.id === p.id && x.public);
  if (!r) return notice(s, 'That company is not publicly traded.', true);
  const quantity = Number(p.quantity);
  if (!Number.isInteger(quantity) || quantity <= 0 || quantity > 100000) return notice(s, 'Enter 1–100,000 whole shares.', true);
  const amount = Math.round(quantity * r.stock);
  if (p.sell) {
    if (r.shares < quantity) return notice(s, 'You do not own that many shares.', true);
    r.shares -= quantity; s.cash += Math.round(amount * 0.995);
    ledger(s, `Sell ${quantity} ${r.name} shares`, Math.round(amount * 0.995), 'Investment');
    return notice(s, `Sold ${quantity} shares of ${r.name} for ${money(amount * 0.995)}.`);
  }
  if (spend(s, Math.round(amount * 1.005), `Buy ${quantity} ${r.name} shares`, 'Investment')) return s;
  r.shares += quantity;
  return notice(s, `Bought ${quantity} shares of ${r.name} at $${r.stock.toFixed(2)} plus fees.`);
}

function announcement(s, p) {
  const text = String(p.text || '').trim().slice(0, 280);
  if (!text) return notice(s, 'Write a message first.', true);
  if (s.lastPostDay === s.day) return notice(s, 'Give your announcement a day to reach its audience.', true);
  const tone = p.tone || 'announce';
  const legal = departmentPower(s, 'Legal');
  const people = departmentPower(s, 'People');
  let gain = tone === 'apologize' ? 5 : tone === 'research' ? 3 : tone === 'defend' ? 2 + legal * 3 : 2;
  const backlash = chance(s, tone === 'hype' ? 0.35 : 0.08);
  if (backlash) gain -= 3;
  s.reputation = clamp(s.reputation + gain, 0, 100);
  s.lastPostDay = s.day; s.stats.announcements += 1;
  if (tone === 'research') { s.rivals.forEach(r => { r.agiSeen = clamp(r.agiSeen - 1, 0, 100); }); }
  if (tone === 'apologize') s.employees.forEach(e => { e.morale = clamp(e.morale + 2 + people * 3, 3, 100); });
  post(s, `${s.name} CEO`, '@ceo', 'You', text, '#c6dda9');
  event(s, 'Your message is making the rounds', `Public reputation ${gain >= 0 ? '+' : ''}${Math.round(gain)}.${backlash ? ' Some of it did not land.' : ''}`, 'social', gain >= 0 ? 'good' : 'bad');
  return notice(s, `Announcement published. Reputation ${gain >= 0 ? '+' : ''}${Math.round(gain)}.`);
}
