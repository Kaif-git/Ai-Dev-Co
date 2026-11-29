import { SAVE_VERSION, CANDIDATES, FIELDS, PRODUCT_TYPES, STARTUPS, DEPARTMENTS, clamp, dateLabel } from './data.js';

const copy = s => structuredClone(s);
const uid = (s, prefix) => `${prefix}-${s.day}-${++s.serial}`;
export const salaryTotal = s => s.employees.reduce((a, e) => a + e.salary, 0);
export const averageSkill = (s, department) => {
  const team = s.employees.filter(e => !department || e.department === department);
  return team.length ? team.reduce((a, e) => a + e.skill * (0.6 + e.morale / 250), 0) / team.length : 0;
};
export const modelScore = m => Math.round(Object.values(m.capabilities).reduce((a, b) => a + b, 0) / Object.keys(m.capabilities).length);
export const activeProducts = s => s.products.filter(p => p.status === 'live');
export const dailyRevenue = s => activeProducts(s).reduce((a, p) => a + p.customers * p.price / 30, 0);
export const dailyCompute = s => 650 + (s.compute - (s.computeOwned || 0)) * 4 + (s.computeOwned || 0) * 1.5 + activeProducts(s).reduce((a, p) => a + p.customers * 0.006 * (1 - (s.knowledge.efficiency || 0) / 160), 0);
export const dailyCosts = s => dailyCompute(s) + 180 + s.marketing / 30 + salaryTotal(s) / 30;
export const runway = s => { const burn = dailyCosts(s) - dailyRevenue(s); return burn > 0 ? Math.max(0, Math.floor(s.cash / burn)) : Infinity; };
export const computeUsed = s => s.research.filter(r => r.status === 'active').reduce((a, r) => a + r.compute, 0) + s.models.filter(m => m.status === 'training').reduce((a, m) => a + m.compute, 0);
export const marketShare = s => {
  const total = activeProducts(s).reduce((a, p) => a + p.customers, 0) + s.rivals.reduce((a, r) => a + r.customers, 0) + 30000;
  return activeProducts(s).reduce((a, p) => a + p.customers, 0) / total * 100;
};
export const agiCapabilities = s => {
  const m = [...s.models].filter(m => m.status !== 'training').sort((a, b) => modelScore(b) - modelScore(a))[0];
  return ['reasoning', 'science', 'autonomy', 'memory', 'generalization', 'coding', 'math', 'reliability'].map(key => ({ key, value: m?.capabilities[key] || 0 }));
};
export const agiProgress = s => Math.round(agiCapabilities(s).reduce((a, c) => a + Math.min(100, c.value / 85 * 100), 0) / 8);
export const isAGI = s => agiCapabilities(s).every(c => c.value >= (c.key === 'reliability' ? 75 : 85));

export function createGame(name = 'Atlas Intelligence') {
  return {
    version: SAVE_VERSION, name, day: 0, serial: 100, seed: 73421, cash: 850000, ownership: 100, debt: 0,
    valuation: 2400000, confidence: 72, reputation: 65, compute: 160, computeOwned: 0, marketing: 6000,
    employees: [
      { id: 'e1', name: 'Jordan Lee', role: 'Research lead', department: 'Research', skill: 82, creativity: 88, salary: 11000, morale: 86, color: '#d6b9a5', trait: 'Visionary' },
      { id: 'e2', name: 'Ava Patel', role: 'ML engineer', department: 'Engineering', skill: 79, creativity: 76, salary: 9500, morale: 88, color: '#b9c8de', trait: 'Pragmatic' },
      { id: 'e3', name: 'Theo Wilson', role: 'Product engineer', department: 'Product', skill: 75, creativity: 85, salary: 8500, morale: 84, color: '#c9d4b0', trait: 'Creative' },
      { id: 'e4', name: 'Sofia Garcia', role: 'Research engineer', department: 'Research', skill: 77, creativity: 80, salary: 9000, morale: 85, color: '#d7bccc', trait: 'Collaborative' },
    ],
    officeDesks: 0,
    candidates: copy(CANDIDATES), knowledge: { reasoning: 18, coding: 12, efficiency: 10, safety: 12 },
    research: [{ id: 'r0', name: 'Better reasoning, better models', field: 'reasoning', team: ['e1', 'e4'], budget: 40000, compute: 40, progress: 24, status: 'active', policy: 'Proprietary' }],
    models: [{ id: 'm0', name: 'Atlas 0.1', specialization: 'General purpose', status: 'ready', released: false, progress: 100, compute: 0, capabilities: { reasoning: 36, coding: 32, math: 29, generalization: 34, memory: 25, autonomy: 20, multimodal: 18, reliability: 42, science: 23, efficiency: 35, robotics: 8 }, evaluations: 0 }],
    products: [],
    rivals: [
      { id: 'nexus', name: 'Nexus AI', short: 'N', color: '#9182b4', cash: 1400000, quality: 48, customers: 14500, price: 20, reputation: 72, stock: 32.4, public: true, strategy: 'Consumer-first', progress: 38, shares: 0 },
      { id: 'cortex', name: 'Cortex Labs', short: 'C', color: '#c19164', cash: 2200000, quality: 43, customers: 4800, price: 85, reputation: 65, stock: 0, public: false, strategy: 'Enterprise-first', progress: 31, shares: 0 },
    ],
    startups: STARTUPS.map(s => ({ ...s, stake: 0, acquired: false, failed: false })),
    economy: { employment: 95.8, productivity: 100, automation: 2.4, sentiment: 64 },
    history: [{ day: 0, cash: 850000, revenue: 0, expenses: dailyCompute({ compute: 160, knowledge: { efficiency: 10 }, products: [] }) + 180 + 200 + 38000 / 30, valuation: 2400000, customers: 0, share: 0 }],
    ledger: [{ id: 'opening', day: 0, label: 'Founder capital', amount: 850000, type: 'Funding' }],
    feed: [
      { id: 'f1', day: 0, author: 'TechCurrent', handle: '@techcurrent', role: 'Industry news', avatar: 'TC', color: '#d9c9b5', text: 'The next AI race isn’t just about benchmarks. A new generation of startups is turning research into products. Who will build the next category-defining company?', likes: 248 },
      { id: 'f2', day: 0, author: 'Elena Foster', handle: '@elenabuilds', role: 'Developer', avatar: 'EF', color: '#c5bfdc', text: 'Looking for an AI assistant that can actually keep up with a real codebase. Quality > hype. Show me the evaluations.', likes: 86 },
      { id: 'f3', day: 0, author: 'Marcus Webb', handle: '@marcusvc', role: 'Investor', avatar: 'MW', color: '#bbd1c2', text: 'We’re backing ambitious founders this quarter. The best pitch? A great team, a real product, and a credible path to revenue.', likes: 134 },
    ],
    events: [{ id: 'welcome', day: 0, title: 'A small team. A very big ambition.', text: `${name} is officially open. Your first research project is underway and Atlas 0.1 is ready to become a product.`, type: 'company' }],
    pendingEvent: null, outcome: null, raised: false, boardMeetings: 0, lastBoard: 0, nextRivalRelease: 21,
    monthly: { revenue: 0, compute: 0, payroll: 0, other: 0 }, statements: [],
    milestones: { hired: false, researched: false, trained: false, released: false, revenue: false, funded: false },
    notice: null,
  };
}

function random(s) { s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0; return s.seed / 4294967296; }
function notice(s, text, error = false) { s.notice = { id: ++s.serial, text, error }; return s; }
function event(s, title, text, type = 'company') { s.events.unshift({ id: uid(s, 'event'), day: s.day, title, text, type }); s.events = s.events.slice(0, 60); }
function post(s, author, handle, role, text, color = '#bfd0c3') {
  s.feed.unshift({ id: uid(s, 'post'), day: s.day, author, handle, role, text, color, avatar: author.split(' ').map(w => w[0]).join(''), likes: Math.floor(random(s) * 150) + 12 });
  s.feed = s.feed.slice(0, 60);
}
function ledger(s, label, amount, type) { s.ledger.unshift({ id: uid(s, 'entry'), day: s.day, label, amount, type }); s.ledger = s.ledger.slice(0, 160); }
function spend(s, amount, label, type = 'Operations') {
  if (!Number.isFinite(amount) || amount < 0) return notice(s, 'Enter a valid positive amount.', true);
  if (s.cash < amount) return notice(s, `Not enough cash. ${label} requires $${Math.round(amount).toLocaleString()}.`, true);
  s.cash -= amount; ledger(s, label, -amount, type); return null;
}
function valueCompany(s) {
  const annualRevenue = dailyRevenue(s) * 365;
  const intellectual = Object.values(s.knowledge).reduce((a, b) => a + b, 0) * 6500;
  s.valuation = Math.max(100000, Math.round(s.cash - s.debt + annualRevenue * 7 + intellectual + s.employees.length * 65000 + s.products.length * 80000));
}
function checkOutcome(s) {
  if (s.outcome) return;
  if (s.cash < 0) s.outcome = { won: false, title: 'The runway ran out.', text: 'Your company can no longer meet its obligations. Next time, balance ambition with a sustainable burn rate.' };
  else if (s.confidence <= 5) s.outcome = { won: false, title: 'The board has made its decision.', text: 'Your appointment as CEO has been terminated. Financial discipline and board relationships matter as much as technology.' };
  else if (isAGI(s)) s.outcome = { won: true, title: 'A new kind of intelligence.', text: `${s.name} achieved the prototype’s AGI threshold. The technological race is won. The consequences are only beginning.` };
}

export function advanceDay(state) {
  if (state.outcome || state.pendingEvent) return state;
  const s = copy(state); s.day += 1;
  const revenue = dailyRevenue(s); const compute = dailyCompute(s); const other = 180 + s.marketing / 30;
  s.cash += revenue - compute - other;
  s.monthly.revenue += revenue; s.monthly.compute += compute; s.monthly.other += other;
  s.economy.sentiment = clamp(s.economy.sentiment + (random(s) - 0.5) * 1.2, 25, 90);
  for (const p of s.products) {
    if (p.status === 'building') {
      p.progress = Math.min(100, p.progress + 100 / p.buildDays * (0.65 + averageSkill(s, 'Product') / 160 + s.employees.filter(e => e.department === 'Engineering').length * 0.08));
      if (p.progress >= 100) { p.status = 'ready'; event(s, `${p.name} is ready to launch`, 'Your product passed its internal checks. Set a price and release it from Products.', 'product'); }
      continue;
    }
    if (p.status !== 'live') continue;
    const type = PRODUCT_TYPES.find(t => t.id === p.type);
    const rivalPressure = 1 + s.rivals.reduce((a, r) => a + r.customers, 0) / 80000;
    const priceFit = clamp((type.basePrice * 1.6) / Math.max(3, p.price), 0.12, 2.2);
    const quality = clamp(p.quality / 65, 0.3, 1.8);
    const growth = type.audience / 450 * quality * priceFit * (0.65 + s.reputation / 120) * (0.8 + s.marketing / 15000) * (0.85 + averageSkill(s, 'Sales') / 350) / rivalPressure;
    const churn = p.customers * clamp(0.005 + Math.max(0, p.price / type.basePrice - 1.3) * 0.012 + Math.max(0, 45 - p.quality) * 0.0005, 0.003, 0.08);
    p.customers = Math.max(0, Math.min(type.audience * 0.7, p.customers + growth * (0.85 + random(s) * 0.3) - churn));
    p.totalRevenue += p.customers * p.price / 30;
    p.satisfaction = clamp(60 + p.quality * 0.35 - p.price / type.basePrice * 9);
  }
  for (const r of s.research.filter(r => r.status === 'active')) {
    const team = s.employees.filter(e => r.team.includes(e.id));
    if (!team.length) continue;
    const skill = team.reduce((a, e) => a + e.skill * (0.6 + e.morale / 250), 0) / 100;
    const dataBoost = s.startups.some(x => x.id === 's2' && x.acquired) ? 1.2 : 1;
    r.progress += (1.1 + skill * 1.4) * Math.min(1.3, r.compute / 40) * Math.min(1.4, 0.7 + r.budget / 80000) * dataBoost;
    if (r.progress >= 100) {
      r.progress = 100; r.status = 'complete';
      const breakthrough = random(s) < 0.18;
      const gain = Math.round(15 + skill * 5 + (breakthrough ? 15 : 0));
      s.knowledge[r.field] = Math.min(100, (s.knowledge[r.field] || 0) + gain);
      s.milestones.researched = true;
      if (r.policy === 'Published' || r.policy === 'Open source') { s.reputation = clamp(s.reputation + 7); s.rivals.forEach(x => x.quality = Math.min(98, x.quality + 2)); }
      if (r.policy === 'Licensed') { s.cash += 45000; ledger(s, `${r.name} licensing`, 45000, 'Licensing'); }
      event(s, breakthrough ? 'A genuine breakthrough.' : 'Research, meet results.', `${r.name} completed. ${FIELDS.find(f => f.id === r.field).name} knowledge +${gain}.${breakthrough ? ' Your team discovered an unexpected improvement.' : ''}`, 'research');
      post(s, team[0].name, `@${team[0].name.split(' ')[0].toLowerCase()}research`, 'Researcher', `${breakthrough ? 'Sometimes the experiment works better than you dared to hope.' : 'Another step forward.'} Our ${r.field} research is complete. Back to the lab.`, team[0].color);
    }
  }
  for (const m of s.models.filter(m => m.status === 'training')) {
    const engineers = s.employees.filter(e => ['Engineering', 'Research'].includes(e.department));
    if (!engineers.length) continue;
    m.progress += 100 / m.duration * (0.6 + averageSkill(s, 'Engineering') / 180) * Math.min(1.2, m.compute / 60);
    if (m.progress >= 100) {
      m.progress = 100; m.status = 'ready'; m.compute = 0;
      const boost = m.budget / 15000;
      for (const key of Object.keys(m.capabilities)) {
        const research = m.specialization.toLowerCase().includes(key) ? 15 : 0;
        const knowledgeKey = { reliability: 'safety', autonomy: 'agents' }[key] || key;
        const transferKeys = ['reasoning', 'coding', 'math', 'memory', 'science', 'agents'];
        const knowledge = key === 'generalization' ? transferKeys.reduce((sum, k) => sum + (s.knowledge[k] || 0), 0) / transferKeys.length : (s.knowledge[knowledgeKey] || 0);
        m.capabilities[key] = Math.round(clamp(22 + knowledge * 0.65 + boost + research + random(s) * 9 + (key === 'robotics' && s.startups.some(x => x.id === 's3' && x.acquired) ? 12 : 0), 5, 98));
      }
      s.milestones.trained = true;
      event(s, `${m.name} is ready`, `Training complete. Overall capability: ${modelScore(m)}/100. Review its evaluations before deciding to release.`, 'model');
    }
  }
  for (const r of s.rivals) {
    r.progress += 0.6 + random(s) * 0.65;
    r.cash += r.customers * r.price / 30 - r.customers * 0.006 - 1400 - (r.id === 'nexus' ? 1600 : 2300);
    const attractiveness = clamp(r.quality / 50 * 20 / r.price, 0.3, 2);
    r.customers = Math.max(500, r.customers * 0.994 + (r.id === 'nexus' ? 150 : 32) * attractiveness);
    if (r.public) r.stock = Math.max(2, r.stock * (0.987 + random(s) * 0.026) + (r.quality - 45) * 0.002);
    if (s.day >= s.nextRivalRelease) {
      r.quality = Math.min(98, r.quality + 4 + random(s) * 5); r.progress = Math.min(99, r.progress + 5);
      r.customers += 900; s.nextRivalRelease = s.day + 21 + Math.floor(random(s) * 12);
      event(s, `${r.name} ships a major update`, `Public benchmark capability is now approximately ${Math.round(r.quality)}. Expect stronger competition for customers.`, 'rival');
      post(s, r.name, `@${r.id}ai`, 'AI company', `Meet the next generation of ${r.name}. Better reasoning, better results. Available today.`, r.color);
    }
    if (r.cash < 100000) { r.cash += 700000; event(s, `${r.name} raises fresh capital`, 'A $700K financing round extends their runway.', 'rival'); }
  }
  for (const st of s.startups) {
    if (st.failed) continue;
    st.valuation = Math.max(100000, st.valuation * (1 + st.growth / 7 + (random(s) - 0.5) * 0.025));
    if (random(s) < st.risk / 30) { st.failed = true; st.valuation = 0; event(s, `${st.name} has closed`, st.stake ? 'Your investment has been written off.' : 'The startup ran out of funding.', 'investment'); }
  }
  const capability = Math.max(0, ...s.models.map(modelScore));
  s.economy.automation = clamp(2.4 + Math.max(0, capability - 30) * 0.32 + activeProducts(s).reduce((a, p) => a + p.customers, 0) / 15000, 0, 85);
  s.economy.productivity = 100 + s.economy.automation * 0.7;
  s.economy.employment = 95.8 - s.economy.automation * 0.12;
  if (s.day % 30 === 0) {
    const payroll = salaryTotal(s); s.cash -= payroll; s.monthly.payroll = payroll; ledger(s, 'Monthly payroll', -payroll, 'Payroll');
    if (s.debt > 0) { const interest = s.debt * 0.008; s.cash -= interest; ledger(s, 'Monthly interest', -interest, 'Interest'); }
    s.statements.unshift({ month: s.day / 30, ...s.monthly, profit: s.monthly.revenue - s.monthly.compute - s.monthly.payroll - s.monthly.other });
    s.statements = s.statements.slice(0, 24); s.monthly = { revenue: 0, compute: 0, payroll: 0, other: 0 };
    event(s, 'Your monthly numbers are in', `Revenue ${Math.round(s.statements[0].revenue).toLocaleString()} · Net result ${Math.round(s.statements[0].profit).toLocaleString()}. Review Finance for the full statement.`, 'finance');
    if (s.cash < salaryTotal(s) * 2) s.confidence = clamp(s.confidence - 6);
    s.employees.forEach(e => e.morale = clamp(e.morale + (s.cash > payroll * 3 ? 1 : -5)));
  }
  if (s.day % 90 === 0) {
    s.boardMeetings += 1; s.lastBoard = s.day;
    const healthy = s.cash > salaryTotal(s) * 3;
    const performing = activeProducts(s).length > 0 && dailyRevenue(s) > dailyCosts(s) * 0.6;
    s.confidence = clamp(s.confidence + (healthy ? 4 : -12) + (performing ? 7 : -4) + (s.milestones.researched ? 3 : -3));
    s.pendingEvent = { id: uid(s, 'board'), type: 'board', title: `Quarter ${s.boardMeetings} · Board review`, text: `Cash reserves are ${healthy ? 'healthy' : 'below the board’s target'}. ${performing ? 'Your commercial traction is encouraging.' : 'The board wants a clearer path to revenue.'} Current confidence: ${Math.round(s.confidence)}%. Choose your commitment for the next quarter.`, options: [
      { id: 'discipline', label: 'Prioritize sustainability', detail: 'Cut marketing to $3K/month. Confidence +8.', effect: 'discipline' },
      { id: 'growth', label: 'Double down on growth', detail: 'Marketing $12K/month. Confidence −3; faster adoption.', effect: 'growth' },
      { id: 'research', label: 'Protect the mission', detail: 'Confidence +2 if research completed; otherwise −8.', effect: 'research' },
    ] };
  } else if (s.day % 17 === 0) {
    const events = [
      { type: 'talent', title: 'Your team wants a seat at the table.', text: 'A research engineer has a promising side project. Giving the team exploration time costs $8,000, but could improve morale and future capabilities.', options: [{ id: 'invest', label: 'Fund exploration · $8K', detail: 'Morale +8; reasoning knowledge +4.', effect: 'explore' }, { id: 'focus', label: 'Stay focused on the roadmap', detail: 'No cost. Morale −4.', effect: 'ignoreTalent' }] },
      { type: 'press', title: 'A journalist is asking hard questions.', text: 'TechCurrent wants to know how you evaluate model reliability. A transparent response could build trust; a polished announcement avoids detail but may look evasive.', options: [{ id: 'transparent', label: 'Publish the evaluations', detail: 'Reputation +6. Rivals learn from your approach.', effect: 'transparent' }, { id: 'hype', label: 'Focus on the vision', detail: 'Reputation −3; no research leakage.', effect: 'hype' }] },
    ];
    s.pendingEvent = { ...events[Math.floor(s.day / 17) % events.length], id: uid(s, 'decision') };
  }
  if (dailyRevenue(s) > 0) s.milestones.revenue = true;
  valueCompany(s);
  s.history.push({ day: s.day, cash: Math.round(s.cash), revenue: Math.round(dailyRevenue(s)), expenses: Math.round(dailyCosts(s)), valuation: s.valuation, customers: Math.round(activeProducts(s).reduce((a, p) => a + p.customers, 0)), share: +marketShare(s).toFixed(2) });
  s.history = s.history.slice(-180);
  checkOutcome(s); return s;
}

export function applyAction(state, action) {
  if (state.outcome && !['NEW_GAME', 'LOAD'].includes(action.type)) return state;
  if (state.pendingEvent && !['RESOLVE_EVENT', 'NEW_GAME', 'LOAD'].includes(action.type)) return notice(copy(state), 'Resolve the pending decision before continuing.', true);
  const s = copy(state); const p = action.payload || {};
  switch (action.type) {
    case 'NEW_GAME': return createGame(p.name?.trim().slice(0, 40) || 'Atlas Intelligence');
    case 'LOAD': return p.state;
    case 'ADVANCE': { let next = state; for (let i = 0; i < (p.days || 1); i++) { const before = next; next = advanceDay(next); if (next === before) break; } return next; }
    case 'HIRE': {
      const c = s.candidates.find(c => c.id === p.id); if (!c) return notice(s, 'This candidate is no longer available.', true);
      if (spend(s, c.fee, `Recruiting ${c.name}`, 'Recruiting')) return s;
      s.employees.push({ ...c, id: uid(s, 'employee'), morale: 85 }); s.candidates = s.candidates.filter(x => x.id !== c.id); s.milestones.hired = true;
      event(s, `Welcome aboard, ${c.name.split(' ')[0]}`, `${c.role} joined ${c.department}. Monthly salary: $${c.salary.toLocaleString()}.`, 'people'); return notice(s, `${c.name} joined your team.`);
    }
    case 'EMPLOYEE': {
      const e = s.employees.find(e => e.id === p.id); if (!e) return s;
      if (p.fire) { if (s.employees.length <= 1) return notice(s, 'Keep at least one employee.', true); if (spend(s, e.salary / 2, `Severance for ${e.name}`, 'Payroll')) return s; s.employees = s.employees.filter(x => x.id !== e.id); s.research.forEach(r => r.team = r.team.filter(id => id !== e.id)); s.employees.forEach(x => x.morale = clamp(x.morale - 3)); }
      else if (p.department && DEPARTMENTS.includes(p.department)) { e.department = p.department; e.morale = clamp(e.morale + 2); }
      else if (p.promote) { if (spend(s, e.salary * 0.15, `Promotion for ${e.name}`, 'Payroll')) return s; e.salary = Math.round(e.salary * 1.15); e.skill = clamp(e.skill + 5); e.morale = clamp(e.morale + 12); e.role = `Senior ${e.role.replace('Senior ', '')}`; }
      else if (p.train) { if (spend(s, 4000, `Training for ${e.name}`, 'Training')) return s; e.skill = clamp(e.skill + 4); e.morale = clamp(e.morale + 5); }
      return notice(s, 'Team updated.');
    }
    case 'RESEARCH': {
      const f = FIELDS.find(f => f.id === p.field); const team = s.employees.filter(e => (p.team || []).includes(e.id));
      if (!f || !team.length) return notice(s, 'Choose a field and at least one researcher.', true);
      if (s.research.some(r => r.field === f.id && r.status === 'active')) return notice(s, 'A project in this field is already active.', true);
      const budget = Number(p.budget); const compute = Number(p.compute);
      if (!Number.isFinite(budget) || budget < f.baseCost || budget > 250000 || compute < 10 || compute > 160) return notice(s, `Budget must be $${f.baseCost.toLocaleString()}–$250K; compute 10–160 units.`, true);
      if (computeUsed(s) + compute > s.compute) return notice(s, 'Not enough free compute. Expand capacity in Research.', true);
      if (spend(s, budget, `Research: ${f.name}`, 'Research')) return s;
      s.research.push({ id: uid(s, 'research'), name: `${f.name} initiative`, field: f.id, team: team.map(e => e.id), budget, compute, progress: 0, status: 'active', policy: p.policy || 'Proprietary' });
      return notice(s, `${f.name} project started.`);
    }
    case 'CANCEL_RESEARCH': { const r = s.research.find(r => r.id === p.id && r.status === 'active'); if (r) { r.status = 'cancelled'; r.compute = 0; } return notice(s, 'Project stopped. Remaining budget is not recoverable.'); }
    case 'OFFICE_BUILD': {
      if ((state.officeDesks || 0) >= 4) return notice(s, 'This floor is at capacity. Office expansion is planned for the Godot version.', true);
      if (spend(s, 3000, 'Additional workstation', 'Office')) return s;
      s.officeDesks = (s.officeDesks || 0) + 1;
      return notice(s, 'Workstation installed. One more seat for your next great hire.');
    }
    case 'COMPUTE': {
      const cost = p.buy ? 60000 : 12000; if (spend(s, cost, p.buy ? '80-unit GPU cluster' : 'Cloud capacity +80', 'Infrastructure')) return s;
      s.compute += 80; if (p.buy) { s.computeOwned += 80; } return notice(s, '80 compute units added. Active projects can use the new capacity.');
    }
    case 'TRAIN': {
      const name = String(p.name || '').trim().slice(0, 40); const budget = Number(p.budget); const compute = Number(p.compute);
      if (!name || !Number.isFinite(budget) || budget < 30000 || budget > 300000 || compute < 20 || compute > 240) return notice(s, 'Add a name, a $30K–$300K budget, and 20–240 compute units.', true);
      if (!s.employees.some(e => e.department === 'Engineering')) return notice(s, 'Assign at least one engineer before training.', true);
      if (computeUsed(s) + compute > s.compute) return notice(s, 'Not enough free compute. Expand capacity first.', true);
      if (spend(s, budget, `Training: ${name}`, 'Training')) return s;
      const duration = Math.max(7, Math.round(21 - budget / 25000));
      s.models.push({ id: uid(s, 'model'), name, specialization: p.specialization || 'General purpose', status: 'training', released: false, progress: 0, budget, compute, duration, capabilities: Object.fromEntries(['reasoning', 'coding', 'math', 'generalization', 'memory', 'autonomy', 'multimodal', 'reliability', 'science', 'efficiency', 'robotics'].map(k => [k, 0])), evaluations: 0 });
      return notice(s, `${name} training started. Estimated ${duration} days.`);
    }
    case 'RELEASE_MODEL': { const m = s.models.find(m => m.id === p.id && m.status === 'ready'); if (!m) return s; m.released = true; m.status = 'released'; s.reputation = clamp(s.reputation + (modelScore(m) >= 40 ? 3 : -5)); event(s, `${m.name} released`, `Public capability score: ${modelScore(m)}/100. Build a product to turn this research into revenue.`, 'model'); post(s, s.name, '@atlasintelligence', 'AI company', `${m.name} is here. ${modelScore(m) >= 50 ? 'A meaningful step forward.' : 'Our first step toward something bigger.'} Evaluations are public.`); return notice(s, 'Model published. You can now build products with it.'); }
    case 'EVALUATE': { const m = s.models.find(m => m.id === p.id); if (!m || m.status === 'training') return s; if (spend(s, 2500, `Independent evaluation: ${m.name}`, 'Research')) return s; m.evaluations += 1; m.capabilities.reliability = clamp(m.capabilities.reliability + 3); return notice(s, 'Evaluation complete. Reliability improved by 3 points.'); }
    case 'PRODUCT': {
      const t = PRODUCT_TYPES.find(t => t.id === p.type); const m = s.models.find(m => m.id === p.model && ['ready', 'released'].includes(m.status));
      const name = String(p.name || '').trim().slice(0, 40);
      if (!t || !m || !name) return notice(s, 'Choose a product type, ready model and product name.', true);
      if (spend(s, t.buildCost, `Build ${name}`, 'Product')) return s;
      s.products.push({ id: uid(s, 'product'), name, type: t.id, model: m.id, price: Number(p.price) || t.basePrice, status: 'building', progress: 0, buildDays: t.days, customers: 0, quality: modelScore(m), satisfaction: 75, totalRevenue: 0 });
      return notice(s, `${name} is in development. Ready in about ${t.days} days.`);
    }
    case 'LAUNCH': { const prod = s.products.find(x => x.id === p.id && x.status === 'ready'); if (!prod) return s; prod.status = 'live'; prod.customers = 100; s.milestones.released = true; s.reputation = clamp(s.reputation + (prod.quality > 35 ? 3 : -4)); event(s, `${prod.name} is live`, `Subscription price: $${prod.price}/month. Your first 100 customers are onboard.`, 'product'); post(s, s.name, '@atlasintelligence', 'AI company', `Introducing ${prod.name}. ${PRODUCT_TYPES.find(t => t.id === prod.type).description} Try it today for $${prod.price}/month.`); return notice(s, 'You’re live! Watch adoption and revenue on the dashboard.'); }
    case 'PRICE': { const prod = s.products.find(x => x.id === p.id); const price = Number(p.price); if (!prod || !Number.isFinite(price) || price < 0 || price > 500) return notice(s, 'Choose a price between $0 and $500.', true); prod.price = price; return notice(s, `Price updated to $${price}/month. Adoption adjusts from the next day.`); }
    case 'RETIRE': { const prod = s.products.find(x => x.id === p.id); if (prod) { prod.status = 'retired'; prod.customers = 0; } return notice(s, 'Product retired.'); }
    case 'MARKETING': { const amount = Number(p.amount); if (!Number.isFinite(amount) || amount < 0 || amount > 100000) return notice(s, 'Marketing must be between $0 and $100K per month.', true); s.marketing = amount; return notice(s, 'Monthly marketing budget updated.'); }
    case 'FUNDRAISE': {
      if (s.raised) return notice(s, 'The prototype’s seed round is already closed. Try debt financing or product revenue.', true);
      if (p.debt) { if (s.debt >= 500000) return notice(s, 'Your credit limit is $500K.', true); s.debt += 250000; s.cash += 250000; ledger(s, 'Venture debt drawdown', 250000, 'Funding'); }
      else { if (s.ownership <= 50) return notice(s, 'You cannot dilute founder ownership below 50%.', true); s.cash += 500000; s.ownership -= 15; s.confidence = clamp(s.confidence - 4); ledger(s, 'Seed extension · 15% equity', 500000, 'Funding'); }
      s.raised = true; s.milestones.funded = true; valueCompany(s); event(s, 'Capital for the next chapter', p.debt ? '$250K venture debt secured at 0.8% monthly interest.' : '$500K raised. Founder ownership diluted by 15 percentage points.', 'finance'); return notice(s, 'Funding secured. Check the updated cash balance.');
    }
    case 'REPAY': { const amount = Math.min(s.debt, 100000); if (!amount) return notice(s, 'You have no outstanding debt.'); if (spend(s, amount, 'Debt repayment', 'Funding')) return s; s.debt -= amount; return notice(s, 'Debt repaid.'); }
    case 'INVEST': {
      const st = s.startups.find(x => x.id === p.id); if (!st || st.failed || st.acquired) return s;
      const stake = p.acquire ? 100 : 15; if (st.stake >= 100) return notice(s, 'You already own this company.');
      const added = stake - st.stake; const cost = Math.round(st.valuation * added / 100 * (p.acquire ? 1.2 : 1));
      if (spend(s, cost, `${p.acquire ? 'Acquire' : 'Invest in'} ${st.name}`, 'Investment')) return s;
      st.stake = stake; st.acquired = p.acquire; event(s, `${st.name}: ${st.acquired ? 'acquired' : 'investment secured'}`, st.acquired ? st.perk : `You now own ${st.stake}% of the company.`, 'investment'); return notice(s, st.acquired ? st.perk : `You own ${st.stake}% of ${st.name}.`);
    }
    case 'STOCK': {
      const r = s.rivals.find(x => x.id === p.id && x.public); if (!r) return s; const quantity = Number(p.quantity);
      if (!Number.isInteger(quantity) || quantity <= 0 || quantity > 10000) return notice(s, 'Enter a whole number of shares from 1 to 10,000.', true);
      const amount = quantity * r.stock;
      if (p.sell) { if (r.shares < quantity) return notice(s, 'You do not own that many shares.', true); r.shares -= quantity; s.cash += amount; ledger(s, `Sell ${quantity} ${r.name} shares`, amount, 'Investment'); }
      else { if (spend(s, amount, `Buy ${quantity} ${r.name} shares`, 'Investment')) return s; r.shares += quantity; }
      return notice(s, `${p.sell ? 'Sold' : 'Bought'} ${quantity} shares of ${r.name}.`);
    }
    case 'POST': {
      const text = String(p.text || '').trim().slice(0, 280); if (!text) return notice(s, 'Write a message first.', true);
      if (s.lastPostDay === s.day) return notice(s, 'Give your announcement a day to reach its audience.', true);
      const tone = p.tone || 'announce'; const gain = tone === 'apologize' ? 5 : tone === 'research' ? 3 : 2;
      s.reputation = clamp(s.reputation + gain); s.lastPostDay = s.day; post(s, `${s.name} CEO`, '@ceo', 'You', text, '#c6dda9'); event(s, 'Your message is making the rounds', `Public reputation +${gain}.`, 'social'); return notice(s, `Announcement published. Reputation +${gain}.`);
    }
    case 'RESOLVE_EVENT': {
      const pending = s.pendingEvent; if (!pending || !pending.options.some(o => o.id === p.id)) return s;
      const effect = pending.options.find(o => o.id === p.id).effect;
      if (effect === 'discipline') { s.marketing = 3000; s.confidence += 8; }
      if (effect === 'growth') { s.marketing = 12000; s.confidence -= 3; }
      if (effect === 'research') s.confidence += s.milestones.researched ? 2 : -8;
      if (effect === 'explore') { if (spend(s, 8000, 'Team exploration time', 'Research')) return s; s.knowledge.reasoning = clamp(s.knowledge.reasoning + 4); s.employees.forEach(e => e.morale = clamp(e.morale + 8)); }
      if (effect === 'ignoreTalent') s.employees.forEach(e => e.morale = clamp(e.morale - 4));
      if (effect === 'transparent') { s.reputation += 6; s.rivals.forEach(r => r.quality = Math.min(98, r.quality + 1)); }
      if (effect === 'hype') s.reputation -= 3;
      s.confidence = clamp(s.confidence); s.reputation = clamp(s.reputation); event(s, pending.title, `Decision: ${pending.options.find(o => o.id === p.id).label}.`, pending.type); s.pendingEvent = null; checkOutcome(s); return notice(s, 'Decision recorded. Simulation resumed when you press play.');
    }
    default: return s;
  }
}

export function validSave(s) {
  if (!s || s.version !== SAVE_VERSION || !Number.isInteger(s.day) || s.day < 0 || !Number.isFinite(s.cash) || !Number.isFinite(s.seed) || !Number.isFinite(s.compute) || !Number.isFinite(s.confidence) || !Number.isFinite(s.ownership) || !Number.isFinite(s.marketing) || !Number.isFinite(s.debt) || !Number.isFinite(s.reputation) || !Number.isFinite(s.nextRivalRelease) || !Number.isFinite(s.serial)) return false;
  if (![s.employees,s.models,s.products,s.research,s.rivals,s.history,s.startups,s.feed,s.events,s.ledger,s.statements,s.candidates].every(Array.isArray)) return false;
  if (!s.knowledge || !s.economy || !s.monthly || !s.milestones || typeof s.name !== 'string' || s.employees.length < 1) return false;
  if (!s.employees.every(e => typeof e.id === 'string' && typeof e.name === 'string' && Number.isFinite(e.salary) && Number.isFinite(e.skill) && Number.isFinite(e.morale))) return false;
  if (!s.models.every(m => m.capabilities && Object.values(m.capabilities).every(Number.isFinite))) return false;
  if (!s.rivals.every(r => Number.isFinite(r.stock) && Number.isFinite(r.shares) && Number.isFinite(r.cash))) return false;
  if (!s.research.every(r => Array.isArray(r.team) && Number.isFinite(r.progress))) return false;
  if (!s.products.every(p => Number.isFinite(p.price) && Number.isFinite(p.customers) && Number.isFinite(p.quality))) return false;
  if (s.pendingEvent && (!Array.isArray(s.pendingEvent.options) || !s.pendingEvent.options.every(o => typeof o.id === 'string' && typeof o.effect === 'string'))) return false;
  return true;
}
