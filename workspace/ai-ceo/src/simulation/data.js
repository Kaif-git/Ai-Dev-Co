export const SAVE_VERSION = 3;
export const SAVE_KEY = 'ai-ceo-save-v3';
export const DAY_MS = 86400000;
export const START_DATE = Date.UTC(2027, 0, 4);
export const DEPARTMENTS = ['Research', 'Engineering', 'Product', 'Infrastructure', 'Marketing', 'Sales', 'Finance', 'People', 'Legal'];
export const FIELDS = [
  { id: 'reasoning', name: 'Reasoning', description: 'Think through complex, unfamiliar problems.', color: '#8c79bc', capability: 'reasoning', baseCost: 30000 },
  { id: 'coding', name: 'Coding', description: 'Understand, generate and debug software.', color: '#588ab1', capability: 'coding', baseCost: 25000 },
  { id: 'efficiency', name: 'Efficiency', description: 'Do more with less compute and energy.', color: '#5b9b82', capability: 'efficiency', baseCost: 20000 },
  { id: 'safety', name: 'Safety & reliability', description: 'Build models people can actually trust.', color: '#d29c5b', capability: 'reliability', baseCost: 25000 },
  { id: 'memory', name: 'Memory', description: 'Retain context across longer interactions.', color: '#b486a7', capability: 'memory', baseCost: 35000 },
  { id: 'agents', name: 'Agentic systems', description: 'Plan and complete multi-step work.', color: '#6b999d', capability: 'autonomy', baseCost: 45000 },
  { id: 'science', name: 'Scientific research', description: 'Discover new solutions across domains.', color: '#b29554', capability: 'science', baseCost: 45000 },
  { id: 'multimodal', name: 'Multimodality', description: 'Work with text, images and audio.', color: '#c4806d', capability: 'multimodal', baseCost: 35000 },
  { id: 'math', name: 'Mathematics', description: 'Solve formal and quantitative problems.', color: '#7999b5', capability: 'math', baseCost: 30000 },
  { id: 'robotics', name: 'Robotics', description: 'Connect intelligence to the physical world.', color: '#98a06b', capability: 'robotics', baseCost: 55000 },
];
export const PRODUCT_TYPES = [
  { id: 'chatbot', name: 'AI chatbot', market: 'Consumer', basePrice: 20, audience: 180000, buildCost: 20000, days: 5, description: 'An everyday assistant for curious minds.', icon: 'MessageSquare' },
  { id: 'coding', name: 'Coding assistant', market: 'Developer', basePrice: 30, audience: 85000, buildCost: 35000, days: 7, description: 'A pair programmer that never sleeps.', icon: 'Code2' },
  { id: 'api', name: 'Model API', market: 'Developer', basePrice: 15, audience: 65000, buildCost: 15000, days: 4, description: 'Your intelligence, in every application.', icon: 'Braces' },
  { id: 'enterprise', name: 'Workflow agents', market: 'Enterprise', basePrice: 100, audience: 16000, buildCost: 60000, days: 10, description: 'Put repetitive business work on autopilot.', icon: 'Workflow' },
  { id: 'science', name: 'Research assistant', market: 'Specialized', basePrice: 60, audience: 24000, buildCost: 45000, days: 8, description: 'Accelerate the next scientific discovery.', icon: 'FlaskConical' },
];
export const CANDIDATES = [
  { id: 'c1', name: 'Maya Chen', role: 'Research scientist', department: 'Research', skill: 86, creativity: 91, salary: 12500, fee: 6000, color: '#d9b8a3', trait: 'Curious', description: 'Former academic. Big ideas, rigorous experiments.' },
  { id: 'c2', name: 'Alex Rivera', role: 'ML engineer', department: 'Engineering', skill: 82, creativity: 73, salary: 11000, fee: 5000, color: '#adc7d5', trait: 'Pragmatic', description: 'Turns promising experiments into working systems.' },
  { id: 'c3', name: 'Sam Okafor', role: 'Product designer', department: 'Product', skill: 79, creativity: 94, salary: 8500, fee: 4000, color: '#c7b9d7', trait: 'Creative', description: 'Makes powerful technology feel effortless.' },
  { id: 'c4', name: 'Jamie Park', role: 'Growth lead', department: 'Marketing', skill: 84, creativity: 85, salary: 9000, fee: 4500, color: '#c9d4a7', trait: 'Ambitious', description: 'Finds the audience your product deserves.' },
  { id: 'c5', name: 'Noor Hassan', role: 'Infrastructure engineer', department: 'Infrastructure', skill: 88, creativity: 68, salary: 11500, fee: 5500, color: '#e0c496', trait: 'Methodical', description: 'Keeps the clusters online and the costs down.' },
  { id: 'c6', name: 'Leo Martin', role: 'Research engineer', department: 'Research', skill: 74, creativity: 80, salary: 8000, fee: 3000, color: '#a8c9bb', trait: 'Collaborative', description: 'A versatile builder with something to prove.' },
  { id: 'c7', name: 'Priya Shah', role: 'Enterprise sales lead', department: 'Sales', skill: 87, creativity: 77, salary: 10000, fee: 5000, color: '#d8b2bb', trait: 'Persuasive', description: 'Builds relationships that become revenue.' },
  { id: 'c8', name: 'Eli Brooks', role: 'Safety researcher', department: 'Research', skill: 83, creativity: 82, salary: 10500, fee: 4500, color: '#bdc5db', trait: 'Thoughtful', description: 'Asks the difficult questions before launch.' },
];
export const STARTUPS = [
  { id: 's1', name: 'Tensor Forge', category: 'AI infrastructure', valuation: 1800000, growth: 0.014, risk: 0.006, description: 'Orchestration for distributed GPU workloads.', perk: 'Reduces daily compute costs by 15% when acquired.', color: '#b8d4c4' },
  { id: 's2', name: 'Synapse Data', category: 'Data & licensing', valuation: 1200000, growth: 0.01, risk: 0.004, description: 'High-quality, consented training datasets.', perk: 'Accelerates research by 20% when acquired.', color: '#c8bfdd' },
  { id: 's3', name: 'Kinetic Labs', category: 'Robotics', valuation: 3200000, growth: 0.02, risk: 0.012, description: 'General-purpose control for real-world robots.', perk: 'Adds 12 robotics capability to new models when acquired.', color: '#dfc49f' },
];
export const NAV = [
  ['overview', 'Overview', 'LayoutDashboard'], ['office', 'The office', 'Building2'], ['employees', 'People', 'Users'], ['research', 'Research', 'FlaskConical'], ['models', 'Models', 'Box'], ['products', 'Products', 'Layers'],
  ['finance', 'Finance', 'ChartNoAxesCombined'], ['investments', 'Investments', 'Landmark'], ['market', 'The market', 'Globe2'], ['social', 'Social feed', 'MessagesSquare'], ['agi', 'AGI race', 'Sparkles'], ['board', 'Board room', 'BriefcaseBusiness'],
];
export const fmt = (n, digits = 1) => {
  const a = Math.abs(n); const sign = n < 0 ? '−' : '';
  if (a >= 1e9) return `${sign}$${(a / 1e9).toFixed(digits)}B`;
  if (a >= 1e6) return `${sign}$${(a / 1e6).toFixed(digits)}M`;
  if (a >= 1e3) return `${sign}$${(a / 1e3).toFixed(digits)}K`;
  return `${sign}$${Math.round(a).toLocaleString()}`;
};
export const num = n => Math.round(n).toLocaleString('en-US');
export const dateAt = day => new Date(START_DATE + day * DAY_MS);
export const dateLabel = (day, options = { month: 'short', day: 'numeric', year: 'numeric' }) => dateAt(day).toLocaleDateString('en-US', { ...options, timeZone: 'UTC' });
export const initials = name => name.split(' ').map(s => s[0]).join('');
export const clamp = (n, min = 0, max = 100) => Math.min(max, Math.max(min, n));
