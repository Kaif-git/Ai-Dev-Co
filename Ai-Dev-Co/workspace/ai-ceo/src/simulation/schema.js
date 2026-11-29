// Save schema, initial world creation and version migration (GDD §19.4 boundary).
import { SAVE_VERSION, DAYS_PER_MONTH, clamp } from './format.js';
import {
  CANDIDATES, DEPARTMENTS, DIRECTOR_PROFILES, FIELDS, INFRASTRUCTURE, INDUSTRIES, MODEL_CAPABILITIES,
  PRODUCT_BY_ID, RIVAL_TEMPLATES, SCENARIO_BY_ID, STARTUP_CATEGORIES, STARTUPS, TALENT_POOL,
} from './content.js';
import { random } from './rng.js';
import { buildRivals } from './systems/market.js';
import { initEconomy } from './systems/economy.js';
import { initBoard } from './systems/board.js';
import { uid } from './helpers.js';

const copy = value => structuredClone(value);

const blankCapabilities = () => Object.fromEntries(MODEL_CAPABILITIES.map(key => [key, 0]));

function seedEmployee(source, id) {
  const e = copy(source);
  return {
    ...e, id, intelligence: e.intelligence ?? clamp(Math.round(e.skill + e.creativity / 4 - 10), 40, 99),
    experience: e.experience ?? 24, leadership: e.leadership ?? 48, communication: e.communication ?? 66,
    ambition: e.ambition ?? clamp(Math.round(50 + (e.creativity - 70) / 2), 20, 95),
    tenure: 0, head: false, training: 0,
  };
}

/** Deterministic candidate used when the named pool runs dry (§7.1 data-driven talent). */
export function generateCandidate(s, department) {
  const id = department && TALENT_POOL.roles[department] ? department : DEPARTMENTS[Math.min(DEPARTMENTS.length - 1, Math.floor(random(s) * DEPARTMENTS.length))];
  const [role, skillBase, salaryBase] = randomPick(s, TALENT_POOL.roles[id]);
  const skill = clamp(skillBase + Math.round(random(s) * 12 - 6), 55, 95);
  const creativity = clamp(60 + Math.round(random(s) * 34), 40, 98);
  const name = `${randomPick(s, TALENT_POOL.first)} ${randomPick(s, TALENT_POOL.last)}`;
  const intelligence = clamp(skill + Math.round(random(s) * 10 - 4), 50, 98);
  const experience = Math.round(8 + random(s) * 55);
  return {
    id: uid(s, 'candidate'), name, role, department: id, skill, creativity, intelligence, experience,
    leadership: clamp(40 + Math.round(random(s) * 45), 30, 92), communication: clamp(50 + Math.round(random(s) * 40), 35, 95),
    salary: Math.round((salaryBase + (skill - skillBase) * 180) / 100) * 100,
    fee: Math.round((salaryBase * 0.45 + skill * 25) / 250) * 250,
    color: randomPick(s, ['#d9b8a3', '#adc7d5', '#c7b9d7', '#c9d4a7', '#e0c496', '#a8c9bb', '#d8b2bb', '#bdc5db']),
    trait: randomPick(s, ['Curious', 'Pragmatic', 'Creative', 'Ambitious', 'Methodical', 'Collaborative', 'Persuasive', 'Thoughtful']),
    ambition: Math.round(35 + random(s) * 55),
    description: randomPick(s, ['Quietly the best operator in the room.', 'Has shipped things you have used.', 'Wants ownership, not a ticket queue.', 'Asks the question that changes the plan.']),
  };
}

const randomPick = (s, list) => list[Math.min(list.length - 1, Math.floor(random(s) * list.length))];

function buildStartups(s, seed = true) {
  const named = STARTUPS.map(st => ({ ...copy(st), stage: 'Seed', revenue: Math.round(st.valuation * 0.06), stake: 0, acquired: false, failed: false, integration: 0, product: null }));
  const extra = Array.from({ length: 3 }, (_, i) => {
    const cat = seed ? STARTUP_CATEGORIES[(i + 3) % STARTUP_CATEGORIES.length] : randomPick(s, STARTUP_CATEGORIES);
    const valuation = Math.round((400000 + random(s) * 3200000) / 10000) * 10000;
    return {
      id: `s${i + 4}`, name: `${randomPick(s, ['Vector', 'Lumen', 'Quanta', 'Orbit', 'Pilot', 'Cobalt', 'Delta', 'Nimbus'])} ${randomPick(s, ['Works', 'Systems', 'Labs', 'Foundry', 'Grid', 'Studio', 'Logic'])}`,
      category: cat.name, categoryId: cat.id, valuation, revenue: Math.round(valuation * (0.02 + random(s) * 0.08)),
      growth: cat.growth, risk: cat.risk, stage: randomPick(s, ['Seed', 'Series A', 'Series B']),
      description: randomPick(s, [
        `Vertical tools for ${randomPick(s, ['logistics', 'clinical trials', 'insurance claims', 'legal review', 'energy trading'])}.`,
        'Sells the boring layer everybody else depends on.',
        'Tiny team, suspiciously good numbers.',
      ]),
      perk: perkFor(cat), color: randomPick(s, ['#b8d4c4', '#c8bfdd', '#dfc49f', '#bcd0dd', '#d9c1c7']), stake: 0, acquired: false, failed: false, integration: 0, product: null,
    };
  });
  return [...named, ...extra];
}

export const perkFor = cat => ({
  compute: 'Acquiring reduces company-wide compute and inference costs by 22%.',
  research: 'Acquiring accelerates research output by 20%.',
  capability: 'Acquired labs add 12 robotics capability to every new model.',
  model: 'Acquiring adds 6 points to every capability of new models.',
  adoption: 'Acquiring improves customer acquisition by 12%.',
  revenue: 'Adds a services revenue stream while you hold a stake.',
  agi: 'Acquiring adds 15% to your hidden AGI programme pace.',
}[cat.perkType] || 'Acquisition benefit pending diligence.');

export function createGame(name = 'Atlas Intelligence', scenarioId = 'bootstrapped') {
  const scenario = SCENARIO_BY_ID[scenarioId] || SCENARIO_BY_ID.bootstrapped;
  const s = {
    version: SAVE_VERSION, name: String(name).slice(0, 40) || 'Atlas Intelligence', scenario: scenario.id,
    day: 0, hour: 8, serial: 100, seed: 73421, outcome: null, sandbox: false, notice: null,
    scenarioTempo: scenario.tempo || 1, agiTempo: scenario.rivalAgi || 1, scenarioMods: { adoption: scenario.adoption || 1, margin: scenario.margin || 1, enterprise: scenario.enterprise || 1, consumer: scenario.consumer || 1 },
    cash: scenario.cash, debt: 0, debtRate: 0.008, creditLimit: 500000, ownership: scenario.ownership ?? 100,
    valuation: 2400000, confidence: 72, reputation: scenario.reputation ?? 65, compute: scenario.compute, computeOwned: 0,
    marketing: 6000, trainingBudget: 0,
    office: { floor: 1, rooms: { desk: 0, meeting: 1, lab: 1, server: 0, lounge: 0, training: 0 } },
    employees: [
      { ...seedEmployee({ name: 'Jordan Lee', role: 'Research lead', department: 'Research', skill: 82, creativity: 88, salary: 11000, morale: 86, color: '#d6b9a5', trait: 'Visionary', intelligence: 90, experience: 40, leadership: 78, communication: 82 }, 'e1'), head: true },
      seedEmployee({ name: 'Ava Patel', role: 'ML engineer', department: 'Engineering', skill: 79, creativity: 76, salary: 9500, morale: 88, color: '#b9c8de', trait: 'Pragmatic', intelligence: 84, experience: 30, leadership: 52, communication: 68 }, 'e2'),
      seedEmployee({ name: 'Theo Wilson', role: 'Product engineer', department: 'Product', skill: 75, creativity: 85, salary: 8500, morale: 84, color: '#c9d4b0', trait: 'Creative', intelligence: 80, experience: 22, leadership: 46, communication: 72 }, 'e3'),
      seedEmployee({ name: 'Sofia Garcia', role: 'Research engineer', department: 'Research', skill: 77, creativity: 80, salary: 9000, morale: 85, color: '#d7bccc', trait: 'Collaborative', intelligence: 82, experience: 26, leadership: 50, communication: 78 }, 'e4'),
    ],
    candidates: CANDIDATES.map(c => seedEmployee(c, c.id)),
    knowledge: { reasoning: 18, coding: 12, efficiency: 10, safety: 12 },
    research: [{ id: 'r0', name: 'Better reasoning, better models', field: 'reasoning', team: ['e1', 'e4'], budget: 40000, compute: 40, progress: 24, status: 'active', policy: 'Proprietary', started: 0 }],
    models: [{
      id: 'm0', name: 'Atlas 0.1', specialization: 'general', specializationName: 'General purpose', status: 'ready',
      released: false, channel: null, progress: 100, compute: 0, budget: 0, duration: 0, evaluations: 0, risk: 0,
      capabilities: { reasoning: 36, coding: 32, math: 29, generalization: 34, memory: 25, autonomy: 20, multimodal: 18, reliability: 42, science: 23, efficiency: 35, robotics: 8, planning: 16, transfer: 20 },
    }],
    products: [],
    rivals: [],
    startups: [],
    economy: initEconomy(),
    market: { listed: false, sharePrice: 0, sharesOutstanding: 0, marketCap: 0, investorConfidence: 0, history: [] },
    board: initBoard(),
    agiRace: { winner: null, rivalWon: false, requirementsMet: false, declaredDay: null },
    stats: { releases: 0, incidents: 0, poached: 0, hires: 0, fires: 0, acquisitions: 0, exits: 0, researchDone: 0, breakthroughs: 0, campaigns: 0, announcements: 0 },
    counters: { lowShareDays: 0, obsoleteDays: 0, profitableMonths: 0, revenueAnchor: 0, benchmarkStagnation: 0 },
    history: [{ day: 0, cash: scenario.cash, revenue: 0, expenses: 0, valuation: 2400000, customers: 0, share: 0, automation: 2.4, employment: 95.8, marketIndex: 100, sharePrice: 0 }],
    ledger: [{ id: 'opening', day: 0, label: 'Founder capital', amount: scenario.cash, type: 'Funding' }],
    feed: [
      { id: 'f1', day: 0, hour: 9, author: 'TechCurrent', handle: '@techcurrent', role: 'Industry news', avatar: 'TC', color: '#d9c9b5', text: 'The next AI race isn’t just about benchmarks. A new generation of startups is turning research into products. Who builds the next category-defining company?', likes: 248 },
      { id: 'f2', day: 0, hour: 11, author: 'Elena Foster', handle: '@elenabuilds', role: 'Developer', avatar: 'EF', color: '#c5bfdc', text: 'Looking for an AI assistant that can keep up with a real codebase. Quality > hype. Show me the evaluations.', likes: 86 },
      { id: 'f3', day: 0, hour: 14, author: 'Marcus Webb', handle: '@marcusvc', role: 'Investor', avatar: 'MW', color: '#bbd1c2', text: 'Backing ambitious founders this quarter. Best pitch? Great team, real product, credible path to revenue.', likes: 134 },
    ],
    events: [{ id: 'welcome', day: 0, hour: 8, title: 'A small team. A very large ambition.', text: `${name} is open. Research is underway and Atlas 0.1 is ready to become a product.`, type: 'company', tone: 'good' }],
    pendingEvent: null, cooldowns: {}, raised: 0, lastPostDay: -1, hiringFreeze: 0, flavour: null,
    flags: { regulation: 0, automationDefence: 0, enterprisePush: 0, reskilling: 0, momentum: 0, subsidyWar: 0 },
    monthly: { revenue: 0, compute: 0, inference: 0, payroll: 0, marketing: 0, overhead: 0, interest: 0 },
    statements: [], victories: { achieved: [], progress: {} }, announcements: [], milestones: { hired: false, researched: false, trained: false, released: false, revenue: false, funded: false, agi: false, listed: false },
  };
  s.rivals = buildRivals(s);
  s.startups = buildStartups(s);
  return s;
}

/** Bring an older save forward instead of discarding it. */
export function migrate(save) {
  if (!save || typeof save !== 'object') return null;
  const s = copy(save);
  if (!s.version || s.version < SAVE_VERSION) {
    s.version = s.version || 3;
    // v3 → v4: office rooms, board agents, economy depth, race state, talent detail.
    if (!s.office) s.office = { floor: 1, rooms: { desk: s.officeDesks || 0, meeting: 0, lab: 0, server: 0, lounge: 0, training: 0 } };
    if (!s.office.rooms) s.office.rooms = { desk: s.officeDesks || 0, meeting: 0, lab: 0, server: 0, lounge: 0, training: 0 };
    if (!s.hour) s.hour = 9;
    if (!s.trainingBudget) s.trainingBudget = 0;
    if (!s.board) s.board = { ...initBoard(), meetings: s.boardMeetings || 0, lastMeeting: s.lastBoard || 0 };
    if (!s.board.directors) s.board.directors = initBoard().directors;
    s.board.directors = s.board.directors.map(d => ({ history: [], stance: 'watching', ...d }));
    if (!s.agiRace) s.agiRace = { winner: null, rivalWon: false, requirementsMet: false, declaredDay: null };
    if (!s.stats) s.stats = { releases: 0, incidents: 0, poached: 0, hires: 0, fires: 0, acquisitions: 0, exits: 0, researchDone: 0, breakthroughs: 0, campaigns: 0, announcements: 0 };
    if (!s.counters) s.counters = { lowShareDays: 0, obsoleteDays: 0, profitableMonths: 0, revenueAnchor: 0, benchmarkStagnation: 0 };
    if (!s.victories) s.victories = { achieved: [], progress: {} };
    if (!s.cooldowns) s.cooldowns = {};
    if (!s.flags) s.flags = { regulation: 0, automationDefence: 0, enterprisePush: 0, reskilling: 0, momentum: 0, subsidyWar: 0 };
    if (typeof s.raised !== 'number') s.raised = s.raised ? 1 : 0;
    if (!s.scenarioMods) s.scenarioMods = { adoption: 1, margin: 1, enterprise: 1, consumer: 1 };
    if (!s.scenarioTempo) s.scenarioTempo = 1;
    if (!s.agiTempo) s.agiTempo = 1;
    if (!s.hiringFreeze) s.hiringFreeze = 0;
    if (!s.market) s.market = { listed: false, sharePrice: 0, sharesOutstanding: 0, marketCap: 0, investorConfidence: 0, history: [] };
    if (!s.economy) s.economy = initEconomy();
    if (!s.economy.industries) s.economy.industries = INDUSTRIES.map(i => ({ ...i, automation: 2 + i.exposure }));
    if (!s.economy.demand) s.economy.demand = { consumer: 1, developer: 1, enterprise: 1, specialized: 1 };
    if (s.economy.marketIndex === undefined) Object.assign(s.economy, { marketIndex: 100, bubble: 0, instability: 0, unemployment: 4.2, inflation: 2.1, interestRate: 0.008, recession: false, displacedJobs: 0 });
    s.employees = (s.employees || []).map((e, i) => seedEmployee(e, e.id || `e${i + 1}`));
    s.candidates = (s.candidates || []).map((c, i) => seedEmployee(c, c.id || `c${i + 1}`));
    s.models = (s.models || []).map(m => ({ ...m, capabilities: { ...blankCapabilities(), ...m.capabilities }, specialization: m.specialization === 'General purpose' ? 'general' : m.specialization, specializationName: m.specializationName || m.specialization, channel: m.channel || null, risk: m.risk ?? 0 }));
    s.products = (s.products || []).map(p => ({ ...p, pricing: p.pricing || 'subscription', launchedDay: p.launchedDay ?? null, age: p.age ?? 0, campaign: p.campaign || null, cogs: p.cogs ?? 0 }));
    s.rivals = (s.rivals || []).map((r, i) => {
      const template = RIVAL_TEMPLATES[i % RIVAL_TEMPLATES.length];
      return { ...template, ...r, agi: r.agi ?? r.progress ?? 20, agiSeen: r.agiSeen ?? 0, intel: r.intel ?? 0, nextRelease: r.nextRelease ?? 21, nextMove: r.nextMove ?? 15, products: r.products || template.categories.map(id => ({ type: id, customers: r.customers ? Math.round(r.customers / template.categories.length) : 1000 })), mood: r.mood || 'building', priceHistory: r.priceHistory || [r.price] };
    });
    s.startups = (s.startups || []).map(st => ({ ...st, integration: st.integration ?? 0, stage: st.stage || 'Seed', revenue: st.revenue ?? Math.round(st.valuation * 0.05), categoryId: st.categoryId || 'applications', product: st.product || null }));
    if (!s.startups.length) s.startups = buildStartups({ seed: 1 });
    s.raised = typeof s.raised === 'number' ? s.raised : (s.raised ? 1 : 0);
    s.creditLimit = s.creditLimit ?? 500000; s.debtRate = s.debtRate ?? 0.008;
    s.sandbox = s.sandbox ?? false;
    s.victories.achieved = s.victories.achieved || [];
    s.version = SAVE_VERSION;
    delete s.officeDesks; delete s.boardMeetings; delete s.nextRivalRelease;
  }
  return s;
}

export const isBoardDay = day => day > 0 && day % DAYS_PER_MONTH === 0;
export const fieldNames = () => FIELDS.map(f => f.id);
export const productName = id => PRODUCT_BY_ID[id]?.name || id;
