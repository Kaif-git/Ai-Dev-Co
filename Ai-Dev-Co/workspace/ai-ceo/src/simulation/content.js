// Content catalog — every simulated entity type is described here as data so the
// simulation code stays generic (GDD §19.4). Adding a product category, research
// field, rival or board objective should not require touching the rules engine.

/* ───────────────────────────── Company basics ───────────────────────────── */

export const MODEL_CAPABILITIES = ['reasoning', 'coding', 'math', 'generalization', 'memory', 'autonomy', 'multimodal', 'reliability', 'science', 'efficiency', 'robotics', 'planning', 'transfer'];
export const CAPABILITY_LABELS = {
  reasoning: 'General reasoning', coding: 'Software engineering', math: 'Mathematics', generalization: 'Cross-domain generalization',
  memory: 'Persistent memory', autonomy: 'Autonomous execution', multimodal: 'Multimodality', reliability: 'Safety & reliability',
  science: 'Scientific discovery', efficiency: 'Compute efficiency', robotics: 'Embodied control', planning: 'Long-term planning', transfer: 'Transfer learning',
};
// Research field → capability knowledge. Some capabilities draw on several fields.
export const KNOWLEDGE_FOR = {
  reasoning: ['reasoning'], coding: ['coding'], math: ['math'], memory: ['memory'], autonomy: ['agents'],
  multimodal: ['multimodal'], science: ['science'], efficiency: ['efficiency'], robotics: ['robotics'],
  reliability: ['safety'], generalization: ['reasoning', 'coding', 'math', 'memory', 'science', 'agents'],
  planning: ['agents', 'reasoning', 'memory'], transfer: ['reasoning', 'multimodal', 'coding', 'science', 'memory'],
};

/* ───────────────────────────── Departments ───────────────────────────── */

export const DEPARTMENTS = ['Research', 'Engineering', 'Product', 'Infrastructure', 'Marketing', 'Sales', 'Finance', 'People', 'Legal'];

export const DEPARTMENT_DEFS = [
  { id: 'Research', icon: 'FlaskConical', desired: 5, metric: 'researchSpeed', effect: 'Faster discovery and higher-quality breakthroughs.', effectLabel: 'Research speed' },
  { id: 'Engineering', icon: 'Code2', desired: 6, metric: 'trainingSpeed', effect: 'Faster, more stable model training.', effectLabel: 'Training speed' },
  { id: 'Product', icon: 'Layers', desired: 4, metric: 'productSpeed', effect: 'Faster builds, better usability and polish.', effectLabel: 'Product development' },
  { id: 'Infrastructure', icon: 'Server', desired: 3, metric: 'computeCost', effect: 'Lower compute and inference costs, fewer outages.', effectLabel: 'Infrastructure cost' },
  { id: 'Marketing', icon: 'TrendingUp', desired: 3, metric: 'adoption', effect: 'More customers from the same budget.', effectLabel: 'Customer acquisition' },
  { id: 'Sales', icon: 'Target', desired: 3, metric: 'adoption', effect: 'Closes enterprise deals and retains customers.', effectLabel: 'Sales conversion' },
  { id: 'Finance', icon: 'Wallet', desired: 2, metric: 'overhead', effect: 'Cheaper overhead, better financing terms, earlier warnings.', effectLabel: 'Operating overhead' },
  { id: 'People', icon: 'Users', desired: 2, metric: 'retention', effect: 'Higher morale, fewer resignations, cheaper recruiting.', effectLabel: 'Talent retention' },
  { id: 'Legal', icon: 'ShieldCheck', desired: 2, metric: 'risk', effect: 'Unlocks enterprise contracts and softens controversies.', effectLabel: 'Compliance & risk' },
];

/* ───────────────────────────── Research ───────────────────────────── */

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
export const IP_POLICIES = [
  { id: 'Proprietary', reputation: 0, rivalGain: 0, cash: 0, detail: 'Keep the discovery to yourself. No leakage, no publicity.' },
  { id: 'Published', reputation: 6, rivalGain: 2, cash: 0, detail: 'Reputation +6. Rivals learn from your work.' },
  { id: 'Licensed', reputation: 1, rivalGain: 0, cash: 45000, detail: 'One-off licensing income, modest publicity.' },
  { id: 'Open source', reputation: 9, rivalGain: 3.5, cash: 0, detail: 'Reputation +9. Rivals gain a lot, and adoption broadens.' },
  { id: 'Partner only', reputation: 3, rivalGain: 1, cash: 18000, detail: 'Shared with a research partner: some income, some leakage.' },
];

/* ───────────────────────────── Models ───────────────────────────── */

export const SPECIALIZATIONS = [
  { id: 'general', name: 'General purpose', focus: [], boost: 0, balance: 1, description: 'Broad capability, no single standout. Fits every product.' },
  { id: 'reasoning', name: 'Reasoning model', focus: ['reasoning', 'planning', 'transfer'], boost: 14, balance: 0.9, description: 'Deep thinking at the cost of breadth.' },
  { id: 'coding', name: 'Coding model', focus: ['coding', 'planning'], boost: 15, balance: 0.85, description: 'Software work, agentic edits and debugging.' },
  { id: 'math', name: 'Mathematics model', focus: ['math', 'reasoning'], boost: 16, balance: 0.8, description: 'Formal reasoning and quantitative work.' },
  { id: 'science', name: 'Scientific model', focus: ['science', 'reasoning', 'math'], boost: 14, balance: 0.85, description: 'Hypothesis generation and literature synthesis.' },
  { id: 'multimodal', name: 'Multimodal model', focus: ['multimodal', 'transfer'], boost: 15, balance: 0.85, description: 'Images, audio and video understanding.' },
  { id: 'assistant', name: 'Business assistant', focus: ['memory', 'autonomy', 'planning'], boost: 13, balance: 0.9, description: 'Long context, dependable office work.' },
  { id: 'safety', name: 'Reliability model', focus: ['reliability', 'planning'], boost: 15, balance: 0.9, description: 'Built to be trusted; the AGI race needs this one.' },
  { id: 'robotics', name: 'Embodied model', focus: ['robotics', 'multimodal'], boost: 16, balance: 0.8, description: 'Physical-world control and perception.' },
];
export const RELEASE_CHANNELS = [
  { id: 'public', name: 'Public release', reputation: 3, rivalLearn: 2.5, adoption: 1.15, risk: 1.35, detail: 'Maximum attention, maximum exposure. Weak models embarrass you.' },
  { id: 'beta', name: 'Limited beta', reputation: 1, rivalLearn: 0.5, adoption: 0.85, risk: 0.6, detail: 'Safer, quieter, slower to spread.' },
  { id: 'enterprise', name: 'Enterprise preview', reputation: 0.5, rivalLearn: 0.8, adoption: 0.95, risk: 0.8, enterprise: 1.25, detail: 'Deal-driven. Needs sales and legal capability.' },
  { id: 'private', name: 'Private deployment', reputation: 0, rivalLearn: 0, adoption: 0.8, risk: 0.5, licensing: 1.2, detail: 'No publicity, better margin, rivals learn nothing.' },
];

/* ───────────────────────────── Products ───────────────────────────── */

export const PRICING_MODELS = [
  { id: 'subscription', name: 'Subscription', arpu: 1, adoption: 1, churn: 1, inference: 1, satisfaction: 0, detail: 'Predictable recurring revenue per customer.' },
  { id: 'freemium', name: 'Freemium', arpu: 0.08, adoption: 1.5, churn: 1.1, inference: 1.25, satisfaction: 2, detail: 'A large free base converts a small share. Cheap growth, expensive servers.' },
  { id: 'usage', name: 'Usage-based', arpu: 0.75, adoption: 1.1, churn: 1.25, inference: 2.2, satisfaction: -3, detail: 'Revenue follows workload. Great for APIs, punishing on compute.' },
  { id: 'advertising', name: 'Ad-supported', arpu: 0.11, adoption: 1.9, churn: 1.3, inference: 1.2, satisfaction: -8, adFloor: true, detail: 'Free product, low revenue per user, huge reach, unhappy users.' },
  { id: 'enterprise', name: 'Enterprise licensing', arpu: 2.6, adoption: 0.35, churn: 0.45, inference: 0.8, satisfaction: 4, requires: { Legal: 0.2, Sales: 0.25 }, detail: 'Few customers, very large contracts. Requires Legal and Sales capability.' },
  { id: 'subsidy', name: 'Loss-leading subsidy', arpu: 0.55, adoption: 1.7, churn: 0.8, inference: 1.35, satisfaction: 5, detail: 'Deliberately below cost to buy market share and squeeze rivals.' },
];

export const PRODUCT_TYPES = [
  { id: 'chatbot', name: 'AI chatbot', market: 'Consumer', segment: 'consumer', basePrice: 20, audience: 180000, buildCost: 20000, days: 5, description: 'An everyday assistant for curious minds.', icon: 'MessageSquare', pricing: 'subscription', automation: 0.0009, capabilities: { reasoning: 0.34, reliability: 0.22, memory: 0.2, multimodal: 0.14, coding: 0.1 } },
  { id: 'coding', name: 'Coding assistant', market: 'Developer', segment: 'developer', basePrice: 30, audience: 85000, buildCost: 35000, days: 7, description: 'A pair programmer that never sleeps.', icon: 'Code2', pricing: 'subscription', automation: 0.0021, capabilities: { coding: 0.42, reasoning: 0.24, autonomy: 0.18, planning: 0.09, reliability: 0.07 } },
  { id: 'api', name: 'Model API', market: 'Developer', segment: 'developer', basePrice: 15, audience: 65000, buildCost: 15000, days: 4, description: 'Your intelligence, in every application.', icon: 'Braces', pricing: 'usage', automation: 0.0012, capabilities: { efficiency: 0.3, reasoning: 0.22, coding: 0.22, reliability: 0.16, transfer: 0.1 } },
  { id: 'enterprise', name: 'Workflow agents', market: 'Enterprise', segment: 'enterprise', basePrice: 100, audience: 16000, buildCost: 60000, days: 10, description: 'Put repetitive business work on autopilot.', icon: 'Workflow', pricing: 'enterprise', automation: 0.0075, capabilities: { autonomy: 0.3, planning: 0.24, reliability: 0.2, reasoning: 0.16, memory: 0.1 } },
  { id: 'science', name: 'Research assistant', market: 'Specialized', segment: 'specialized', basePrice: 60, audience: 24000, buildCost: 45000, days: 8, description: 'Accelerate the next scientific discovery.', icon: 'FlaskConical', pricing: 'enterprise', automation: 0.003, capabilities: { science: 0.36, reasoning: 0.24, math: 0.16, memory: 0.14, transfer: 0.1 } },
  { id: 'search', name: 'AI search engine', market: 'Consumer', segment: 'consumer', basePrice: 12, audience: 240000, buildCost: 55000, days: 9, description: 'Answers, with the receipts attached.', icon: 'Search', pricing: 'advertising', automation: 0.0006, capabilities: { reasoning: 0.28, multimodal: 0.2, memory: 0.18, efficiency: 0.18, reliability: 0.16 } },
  { id: 'image', name: 'Image generator', market: 'Consumer', segment: 'consumer', basePrice: 15, audience: 140000, buildCost: 40000, days: 7, description: 'From a sentence to a finished frame.', icon: 'Zap', pricing: 'freemium', automation: 0.0016, capabilities: { multimodal: 0.52, generalization: 0.2, efficiency: 0.14, transfer: 0.14 } },
  { id: 'video', name: 'Video generator', market: 'Consumer', segment: 'consumer', basePrice: 30, audience: 60000, buildCost: 90000, days: 14, description: 'Motion, sound and story on demand.', icon: 'Volume2', pricing: 'subscription', automation: 0.0026, capabilities: { multimodal: 0.5, planning: 0.16, generalization: 0.16, efficiency: 0.18 } },
  { id: 'companion', name: 'Personal AI assistant', market: 'Consumer', segment: 'consumer', basePrice: 18, audience: 200000, buildCost: 50000, days: 9, description: 'Remembers everything. Handles the rest.', icon: 'Heart', pricing: 'subscription', automation: 0.0011, capabilities: { memory: 0.3, reasoning: 0.24, multimodal: 0.18, autonomy: 0.16, reliability: 0.12 } },
  { id: 'support', name: 'Customer service automation', market: 'Enterprise', segment: 'enterprise', basePrice: 120, audience: 20000, buildCost: 55000, days: 9, description: 'Support that scales past its own headcount.', icon: 'Repeat2', pricing: 'enterprise', automation: 0.0088, capabilities: { reliability: 0.28, autonomy: 0.24, reasoning: 0.2, memory: 0.16, multimodal: 0.12 } },
  { id: 'analysis', name: 'Data analysis suite', market: 'Enterprise', segment: 'enterprise', basePrice: 90, audience: 18000, buildCost: 50000, days: 9, description: 'Ask the question, get the decision.', icon: 'ChartNoAxesCombined', pricing: 'enterprise', automation: 0.0044, capabilities: { math: 0.3, science: 0.22, reasoning: 0.22, coding: 0.14, memory: 0.12 } },
];

/* ───────────────────────────── Office & infrastructure ───────────────────────────── */

export const FACILITIES = [
  { id: 'desk', name: 'Workstation', icon: 'Armchair', cost: 3000, upkeep: 25, max: 8, slots: 1, effect: 'capacity', detail: 'One more seat. You cannot hire beyond your desks.' },
  { id: 'meeting', name: 'Meeting room', icon: 'Users', cost: 18000, upkeep: 120, max: 3, effect: 'collaboration', per: 0.05, detail: 'Research and product work +5% each.' },
  { id: 'lab', name: 'Research lab', icon: 'FlaskConical', cost: 40000, upkeep: 260, max: 3, effect: 'researchPower', per: 0.1, detail: 'Research output +10%. Ideas need room to fail.' },
  { id: 'server', name: 'Server room', icon: 'Server', cost: 50000, upkeep: 300, max: 4, effect: 'ownedCompute', per: 40, detail: '+40 owned compute units, cheaper than cloud.' },
  { id: 'lounge', name: 'Break lounge', icon: 'Coffee', cost: 12000, upkeep: 90, max: 2, effect: 'morale', per: 0.06, detail: 'Morale drift +, resignations −.' },
  { id: 'training', name: 'Training room', icon: 'GraduationCap', cost: 20000, upkeep: 110, max: 2, effect: 'skillGrowth', per: 1, detail: 'Doubles monthly skill growth from the training budget.' },
];

export const INFRASTRUCTURE = {
  cloudUnitCost: 4, ownedUnitCost: 1.5, baseLoad: 650, inferencePerCustomer: 0.012,
  clusterUnits: 80, clusterCost: 60000, cloudSetupCost: 12000, baseDeskSlots: 8,
};

/* ───────────────────────────── Talent ───────────────────────────── */

export const TRAITS = [
  { id: 'Visionary', morale: 2, ambition: 8, research: 1.08 },
  { id: 'Pragmatic', morale: 4, ambition: 2, shipping: 1.08 },
  { id: 'Creative', morale: 3, ambition: 6, research: 1.06 },
  { id: 'Ambitious', morale: -1, ambition: 14, shipping: 1.06 },
  { id: 'Methodical', morale: 5, ambition: 1, reliability: 1.08 },
  { id: 'Collaborative', morale: 7, ambition: 3, team: 1.06 },
  { id: 'Persuasive', morale: 2, ambition: 7, sales: 1.1 },
  { id: 'Thoughtful', morale: 6, ambition: 2, safety: 1.1 },
];

export const CANDIDATES = [
  { id: 'c1', name: 'Maya Chen', role: 'Research scientist', department: 'Research', skill: 86, creativity: 91, salary: 12500, fee: 6000, color: '#d9b8a3', trait: 'Curious', intelligence: 93, experience: 34, leadership: 58, communication: 70, description: 'Former academic. Big ideas, rigorous experiments.' },
  { id: 'c2', name: 'Alex Rivera', role: 'ML engineer', department: 'Engineering', skill: 82, creativity: 73, salary: 11000, fee: 5000, color: '#adc7d5', trait: 'Pragmatic', intelligence: 84, experience: 42, leadership: 62, communication: 66, description: 'Turns promising experiments into working systems.' },
  { id: 'c3', name: 'Sam Okafor', role: 'Product designer', department: 'Product', skill: 79, creativity: 94, salary: 8500, fee: 4000, color: '#c7b9d7', trait: 'Creative', intelligence: 80, experience: 28, leadership: 55, communication: 82, description: 'Makes powerful technology feel effortless.' },
  { id: 'c4', name: 'Jamie Park', role: 'Growth lead', department: 'Marketing', skill: 84, creativity: 85, salary: 9000, fee: 4500, color: '#c9d4a7', trait: 'Ambitious', intelligence: 79, experience: 46, leadership: 74, communication: 88, description: 'Finds the audience your product deserves.' },
  { id: 'c5', name: 'Noor Hassan', role: 'Infrastructure engineer', department: 'Infrastructure', skill: 88, creativity: 68, salary: 11500, fee: 5500, color: '#e0c496', trait: 'Methodical', intelligence: 85, experience: 52, leadership: 60, communication: 61, description: 'Keeps the clusters online and the costs down.' },
  { id: 'c6', name: 'Leo Martin', role: 'Research engineer', department: 'Research', skill: 74, creativity: 80, salary: 8000, fee: 3000, color: '#a8c9bb', trait: 'Collaborative', intelligence: 78, experience: 18, leadership: 44, communication: 76, description: 'A versatile builder with something to prove.' },
  { id: 'c7', name: 'Priya Shah', role: 'Enterprise sales lead', department: 'Sales', skill: 87, creativity: 77, salary: 10000, fee: 5000, color: '#d8b2bb', trait: 'Persuasive', intelligence: 82, experience: 58, leadership: 79, communication: 92, description: 'Builds relationships that become revenue.' },
  { id: 'c8', name: 'Eli Brooks', role: 'Safety researcher', department: 'Research', skill: 83, creativity: 82, salary: 10500, fee: 4500, color: '#bdc5db', trait: 'Thoughtful', intelligence: 87, experience: 39, leadership: 57, communication: 74, description: 'Asks the difficult questions before launch.' },
];

// Used by the seeded candidate generator once the named pool is exhausted.
export const TALENT_POOL = {
  first: ['Nadia', 'Owen', 'Ines', 'Kwame', 'Lena', 'Diego', 'Yuki', 'Rosa', 'Tomas', 'Aisha', 'Ben', 'Clara', 'Devon', 'Farah', 'Gustav', 'Hana', 'Ivan', 'Jules', 'Kiara', 'Liam', 'Mira', 'Nils', 'Omar', 'Petra'],
  last: ['Okafor', 'Nakamura', 'Duarte', 'Kaur', 'Vidrio', 'Almeida', 'Berg', 'Rossi', 'Haddad', 'Novak', 'Silva', 'Kovacs', 'Mensah', 'Lindqvist', 'Moreau', 'Tanaka', 'Bright', 'Osei', 'Ferrer', 'Walsh'],
  roles: {
    Research: [['Research scientist', 84, 12500], ['Research engineer', 76, 8600], ['Evaluation scientist', 80, 9800]],
    Engineering: [['ML engineer', 82, 11000], ['Backend engineer', 78, 9800], ['Inference engineer', 80, 10800]],
    Product: [['Product designer', 78, 8500], ['Product manager', 80, 9600], ['Technical writer', 72, 7000]],
    Infrastructure: [['Infrastructure engineer', 86, 11500], ['Data engineer', 80, 10000], ['Cluster operator', 76, 9200]],
    Marketing: [['Growth marketer', 80, 8800], ['Brand lead', 82, 9400], ['Developer advocate', 78, 8600]],
    Sales: [['Enterprise sales lead', 86, 10200], ['Solutions architect', 82, 10600], ['Partnerships manager', 78, 9200]],
    Finance: [['Finance manager', 82, 9600], ['FP&A analyst', 76, 8000], ['Controller', 84, 10800]],
    People: [['People partner', 78, 8200], ['Talent scout', 74, 7400], ['Compensation lead', 80, 9000]],
    Legal: [['Counsel', 84, 11200], ['Compliance analyst', 78, 9200], ['Policy researcher', 76, 8600]],
  },
};

/* ───────────────────────────── Competitors ───────────────────────────── */

export const RIVAL_TEMPLATES = [
  { id: 'nexus', name: 'Nexus AI', short: 'N', color: '#9182b4', strategy: 'Consumer-first', public: true, stock: 32.4, cash: 1400000, quality: 48, customers: 14500, price: 20, reputation: 72, agiRate: 0.5, aggression: 1.15, categories: ['chatbot', 'image'], focus: ['reasoning', 'multimodal'], description: 'Chases reach. Ships fast, prices low, talks loudly.' },
  { id: 'cortex', name: 'Cortex Labs', short: 'C', color: '#c19164', strategy: 'Enterprise-first', public: false, stock: 0, cash: 2200000, quality: 43, customers: 4800, price: 85, reputation: 65, agiRate: 0.62, aggression: 0.8, categories: ['enterprise', 'analysis'], focus: ['autonomy', 'reliability'], description: 'Sells contracts, not subscriptions. Patient and well-funded.' },
  { id: 'helix', name: 'Helix Open', short: 'H', color: '#5f9b8c', strategy: 'Open-weight challenger', public: false, stock: 0, cash: 700000, quality: 39, customers: 6200, price: 8, reputation: 78, agiRate: 0.34, aggression: 1.4, categories: ['api', 'chatbot'], focus: ['efficiency', 'coding'], description: 'Publishes everything. Compresses prices across the industry.' },
  { id: 'aurora', name: 'Aurora Frontier', short: 'A', color: '#b0788f', strategy: 'Frontier research', public: true, stock: 58.2, cash: 4100000, quality: 52, customers: 2100, price: 140, reputation: 68, agiRate: 0.92, aggression: 0.9, categories: ['science', 'enterprise'], focus: ['reasoning', 'science', 'planning'], description: 'Spends like it believes the race ends in five years. It might.' },
];

/* ───────────────────────────── Startups & industries ───────────────────────────── */

export const STARTUP_CATEGORIES = [
  { id: 'infra', name: 'AI infrastructure', perkType: 'compute', perkValue: 0.15, risk: 0.006, growth: 0.014 },
  { id: 'data', name: 'Data & licensing', perkType: 'research', perkValue: 0.2, risk: 0.004, growth: 0.01 },
  { id: 'robotics', name: 'Robotics', perkType: 'capability', perkValue: 12, risk: 0.012, growth: 0.02 },
  { id: 'semiconductor', name: 'Semiconductors', perkType: 'compute', perkValue: 0.22, risk: 0.014, growth: 0.016 },
  { id: 'models', name: 'Model developer', perkType: 'model', perkValue: 6, risk: 0.02, growth: 0.024 },
  { id: 'applications', name: 'AI applications', perkType: 'adoption', perkValue: 0.12, risk: 0.016, growth: 0.03 },
  { id: 'automation', name: 'Automation services', perkType: 'revenue', perkValue: 0.05, risk: 0.01, growth: 0.018 },
  { id: 'labs', name: 'Research laboratory', perkType: 'agi', perkValue: 0.15, risk: 0.022, growth: 0.012 },
];

export const STARTUPS = [
  { id: 's1', name: 'Tensor Forge', category: 'AI infrastructure', categoryId: 'infra', valuation: 1800000, growth: 0.014, risk: 0.006, description: 'Orchestration for distributed GPU workloads.', perk: 'Reduces daily compute costs by 15% when acquired.', color: '#b8d4c4' },
  { id: 's2', name: 'Synapse Data', category: 'Data & licensing', categoryId: 'data', valuation: 1200000, growth: 0.01, risk: 0.004, description: 'High-quality, consented training datasets.', perk: 'Accelerates research by 20% when acquired.', color: '#c8bfdd' },
  { id: 's3', name: 'Kinetic Labs', category: 'Robotics', categoryId: 'robotics', valuation: 3200000, growth: 0.02, risk: 0.012, description: 'General-purpose control for real-world robots.', perk: 'Adds 12 robotics capability to new models when acquired.', color: '#dfc49f' },
];

export const INDUSTRIES = [
  { id: 'software', name: 'Software development', exposure: 1.5, weight: 1.1 },
  { id: 'service', name: 'Customer service', exposure: 1.7, weight: 1 },
  { id: 'admin', name: 'Administration', exposure: 1.35, weight: 1.2 },
  { id: 'finance', name: 'Finance', exposure: 1.1, weight: 0.8 },
  { id: 'creative', name: 'Creative industries', exposure: 0.9, weight: 0.7 },
  { id: 'manufacturing', name: 'Manufacturing', exposure: 0.55, weight: 1.3 },
  { id: 'research', name: 'Scientific research', exposure: 0.95, weight: 0.6 },
  { id: 'education', name: 'Education', exposure: 0.7, weight: 0.8 },
];

/* ───────────────────────────── Board & capital ───────────────────────────── */

export const DIRECTOR_PROFILES = [
  { id: 'financial', name: 'Rosa Delgado', profile: 'Financial investor', priority: 'Profitability and valuation', metric: 'profit', icon: 'Wallet', weight: 1.2, likes: ['profit', 'runway'], dislikes: ['burn'] },
  { id: 'technology', name: 'Ilya Brandt', profile: 'Technology investor', priority: 'Research and innovation', metric: 'capability', icon: 'FlaskConical', weight: 1, likes: ['capability', 'research'], dislikes: ['stagnation'] },
  { id: 'strategic', name: 'Wen Zhao', profile: 'Strategic investor', priority: 'Market dominance', metric: 'share', icon: 'Globe2', weight: 1.1, likes: ['share', 'growth'], dislikes: ['irrelevance'] },
  { id: 'conservative', name: 'Margaret Hale', profile: 'Conservative director', priority: 'Financial stability', metric: 'runway', icon: 'ShieldCheck', weight: 0.9, likes: ['runway', 'cash'], dislikes: ['debt'] },
  { id: 'aggressive', name: 'Toby Vance', profile: 'Aggressive director', priority: 'Rapid expansion', metric: 'growth', icon: 'TrendingUp', weight: 0.9, likes: ['growth', 'share'], dislikes: ['caution'] },
];

// Objectives are expressed against named board metrics so the tracker stays data-driven.
export const BOARD_OBJECTIVES = [
  { id: 'runway90', label: 'Protect the runway', detail: 'Keep at least 90 days of cash runway.', metric: 'runway', target: 90, direction: 'above', reward: 6, penalty: 8, quarter: 1 },
  { id: 'profitable', label: 'Reach break-even', detail: 'Daily revenue must cover daily operating costs.', metric: 'profit', target: 0, direction: 'above', reward: 9, penalty: 10, quarter: 2 },
  { id: 'launch', label: 'Ship a commercial product', detail: 'Take at least one product to market.', metric: 'products', target: 1, direction: 'above', reward: 8, penalty: 9, quarter: 1 },
  { id: 'research', label: 'Advance the frontier', detail: 'Complete a research project.', metric: 'researchDone', target: 1, direction: 'above', reward: 6, penalty: 7, quarter: 1 },
  { id: 'revenue30', label: 'Grow enterprise revenue', detail: 'Lift monthly recurring revenue by 30%.', metric: 'revenueGrowth', target: 30, direction: 'above', reward: 10, penalty: 9, quarter: 3 },
  { id: 'share15', label: 'Take meaningful share', detail: 'Reach 15% of the simulated subscriber market.', metric: 'share', target: 15, direction: 'above', reward: 9, penalty: 8, quarter: 3 },
  { id: 'flagship', label: 'Release a flagship model', detail: 'Publish a model scoring 55 or higher.', metric: 'bestModel', target: 55, direction: 'above', reward: 10, penalty: 8, quarter: 4 },
  { id: 'cash2m', label: 'Hold two million in reserve', detail: 'End the quarter with $2M of cash.', metric: 'cash', target: 2000000, direction: 'above', reward: 7, penalty: 9, quarter: 2 },
  { id: 'capability70', label: 'Close the capability gap', detail: 'Best model capability reaches 70.', metric: 'capability', target: 70, direction: 'above', reward: 12, penalty: 10, quarter: 5 },
  { id: 'train10', label: 'Train ten models', detail: 'Complete ten training runs — the board counts attempts.', metric: 'models', target: 10, direction: 'above', reward: 6, penalty: 6, quarter: 6 },
  { id: 'customers50k', label: 'Half a hundred thousand subscribers', detail: 'Reach 50,000 paying customers.', metric: 'customers', target: 50000, direction: 'above', reward: 11, penalty: 9, quarter: 5 },
  { id: 'debt0', label: 'Clear the debt', detail: 'Outstanding debt at zero.', metric: 'debt', target: 0, direction: 'below', reward: 7, penalty: 8, quarter: 4 },
];

export const FUNDING_ROUNDS = [
  { id: 'seed', name: 'Seed extension', amount: 500000, dilution: 15, confidence: -4, minValuation: 0, detail: 'Extend runway without repayment. Investors expect a product.' },
  { id: 'a', name: 'Series A', amount: 4000000, dilution: 18, confidence: 2, minValuation: 6000000, detail: 'Requires $6M valuation. Scales research and go-to-market.' },
  { id: 'b', name: 'Series B', amount: 22000000, dilution: 16, confidence: 4, minValuation: 40000000, detail: 'Requires $40M valuation. Funds frontier-scale training runs.' },
  { id: 'c', name: 'Series C', amount: 90000000, dilution: 12, confidence: 5, minValuation: 180000000, detail: 'Requires $180M valuation. Compute commitments and global rollout.' },
  { id: 'strategic', name: 'Strategic investment', amount: 6000000, dilution: 10, confidence: -2, minValuation: 12000000, detail: 'A large partner takes a stake. Capital with strings attached.' },
];

export const DEBT_FACILITIES = [
  { id: 'vcdebt', name: 'Venture debt', amount: 250000, limit: 500000, rate: 0.008, detail: 'No dilution, monthly interest, capped credit line.' },
  { id: 'facility', name: 'Revolving credit facility', amount: 2000000, limit: 8000000, rate: 0.0055, minValuation: 25000000, detail: 'Requires $25M valuation. Cheaper capital at scale.' },
];

/* ───────────────────────────── AGI & endings ───────────────────────────── */

// AGI is a demanding multi-capability threshold, never a single progress bar (§16.1).
export const AGI_REQUIREMENTS = [
  { key: 'reasoning', label: 'General reasoning', threshold: 85, note: 'Solve unfamiliar problems without a playbook.' },
  { key: 'transfer', label: 'Transfer learning', threshold: 82, note: 'Carry skill from one domain into another.' },
  { key: 'generalization', label: 'Adaptability & generalization', threshold: 85, note: 'Hold up on work nobody designed the model for.' },
  { key: 'planning', label: 'Long-term planning', threshold: 82, note: 'Sustain a goal across many dependent steps.' },
  { key: 'autonomy', label: 'Autonomous task execution', threshold: 85, note: 'Finish real work without a human in the loop.' },
  { key: 'memory', label: 'Persistent memory', threshold: 80, note: 'Retain and use what was learned earlier.' },
  { key: 'science', label: 'Scientific problem-solving', threshold: 82, note: 'Produce genuinely new, correct results.' },
  { key: 'coding', label: 'Software engineering', threshold: 80, note: 'Build and repair complex systems.' },
  { key: 'reliability', label: 'Safety & reliability', threshold: 75, note: 'Do it dependably. The gate that stops rushed runs.' },
];

export const VICTORY_CONDITIONS = [
  { id: 'technological', name: 'Technological victory', detail: 'Reach the AGI threshold before any competitor.', icon: 'Sparkles' },
  { id: 'financial', name: 'Financial victory', detail: 'Become the most valuable AI company with profitable operations.', icon: 'Wallet', metric: 'valuation', target: 2500000000 },
  { id: 'market', name: 'Market victory', detail: 'Lead three market segments while holding 40% share.', icon: 'Globe2' },
  { id: 'corporate', name: 'Corporate victory', detail: 'Deliver six board objectives and keep your job.', icon: 'BriefcaseBusiness' },
  { id: 'legacy', name: 'Legacy victory', detail: 'Transform the economy while keeping it stable.', icon: 'Trophy' },
];

export const FAILURE_CONDITIONS = [
  { id: 'bankruptcy', name: 'Bankruptcy', detail: 'Cash fell below zero and obligations could not be met.' },
  { id: 'removed', name: 'CEO removal', detail: 'The board lost confidence and replaced you.' },
  { id: 'irrelevance', name: 'Loss of relevance', detail: 'Market share collapsed for a full year with nothing to sell.' },
  { id: 'obsolete', name: 'Technological obsolescence', detail: 'Your frontier capability fell permanently behind the industry.' },
];

export const SCENARIOS = [
  { id: 'bootstrapped', name: 'Bootstrapped seed', difficulty: 'Standard', cash: 850000, compute: 160, ownership: 100, reputation: 65, tempo: 1, rivalAgi: 1, description: 'The baseline run: four employees, one model, a $2M valuation and a lot of nerve.' },
  { id: 'funded', name: 'Fortune-funded', difficulty: 'Relaxed', cash: 2600000, compute: 240, ownership: 78, reputation: 72, tempo: 1.15, rivalAgi: 1.1, description: 'A huge round closed before you started. So did the expectations, and the dilution.' },
  { id: 'open', name: 'Open-weight challenger', difficulty: 'Hard', cash: 620000, compute: 120, reputation: 82, ownership: 100, tempo: 1.25, rivalAgi: 1.15, adoption: 1.25, margin: 0.55, description: 'Beloved by developers, terrible for revenue. Adoption is cheap, money is not.' },
  { id: 'enterprise', name: 'Enterprise grind', difficulty: 'Standard', cash: 1100000, compute: 200, reputation: 55, ownership: 92, tempo: 0.95, rivalAgi: 0.95, enterprise: 1.35, consumer: 0.7, description: 'Long sales cycles, enormous contracts. Nobody buys a chatbot here.' },
];

/* ───────────────────────────── Events & economy ───────────────────────────── */

export const HOUR_FLAVOURS = [
  'A cluster job finished early and nobody complained.', 'An intern asked what the roadmap means this quarter.',
  'The whiteboard has been erased. Twice. Both times by the same person.', 'Support flagged one strange ticket.',
  'Someone shipped a fix at 02:00 and did not tell anyone.', 'The meeting ran eleven minutes over. A record.',
];

export const EVENT_TEMPLATES = [
  {
    id: 'talent-exploration', type: 'talent', weight: 6, cooldown: 40,
    title: 'Your team wants a seat at the table.',
    text: 'A research engineer has a promising side project. Giving the team exploration time costs $8,000, but could improve morale and future capabilities.',
    options: [
      { id: 'invest', label: 'Fund exploration · $8K', detail: 'Morale +8; reasoning knowledge +4.', effect: 'explore' },
      { id: 'focus', label: 'Stay focused on the roadmap', detail: 'No cost. Morale −4.', effect: 'ignoreTalent' },
    ],
  },
  {
    id: 'press-evals', type: 'press', weight: 5, cooldown: 45,
    title: 'A journalist is asking hard questions.',
    text: 'TechCurrent wants to know how you evaluate model reliability. A transparent response could build trust; a polished announcement avoids detail but may look evasive.',
    options: [
      { id: 'transparent', label: 'Publish the evaluations', detail: 'Reputation +6. Rivals learn from your approach.', effect: 'transparent' },
      { id: 'hype', label: 'Focus on the vision', detail: 'Reputation −3; no research leakage.', effect: 'hype' },
    ],
  },
  {
    id: 'poach', type: 'people', weight: 5, cooldown: 30, requires: 'poachable',
    title: 'A competitor is calling your best engineer.',
    text: '{rival} has offered {employee} a package worth 40% more. Word is spreading through the office, and morale in {department} is wobbling.',
    options: [
      { id: 'counter', label: 'Match with a raise · {cost}', detail: 'Retention +, payroll +, morale restored.', effect: 'counterOffer' },
      { id: 'let', label: 'Let them go', detail: 'Morale −6 across the team. Recruiting costs later.', effect: 'loseEmployee' },
      { id: 'talk', label: 'Have the honest conversation', detail: 'Cheap. People department makes it work more often.', effect: 'talkEmployee' },
    ],
  },
  {
    id: 'price-war', type: 'market', weight: 5, cooldown: 35, requires: 'rivalPressure',
    title: '{rival} just cut prices by 40%.',
    text: 'Their consumer offering is now cheaper than yours and the press is writing about a price war. Your CFO wants a decision before the next earnings cycle.',
    options: [
      { id: 'match', label: 'Match them on your cheapest product', detail: 'Subsidise to defend share. Burn increases.', effect: 'priceMatch' },
      { id: 'hold', label: 'Hold price, sell quality', detail: 'Short-term share loss, healthier margin.', effect: 'priceHold' },
      { id: 'premium', label: 'Move upmarket instead', detail: 'Marketing +$4K, enterprise focus, consumer share drops.', effect: 'pricePremium' },
    ],
  },
  {
    id: 'bubble', type: 'economy', weight: 4, cooldown: 120, requires: 'bubble',
    title: 'Everyone agrees this market is overpriced.',
    text: 'AI equities have run far ahead of earnings. Your finance lead suggests raising now; your board would rather you build.',
    options: [
      { id: 'raise', label: 'Raise into the froth', detail: 'Better round terms while sentiment is high.', effect: 'bubbleRaise' },
      { id: 'build', label: 'Ignore the noise, keep building', detail: 'Reputation +2 with the research crowd.', effect: 'bubbleBuild' },
    ],
  },
  {
    id: 'layoff-wave', type: 'economy', weight: 4, cooldown: 90, requires: 'displacement',
    title: 'A automation-driven layoff is trending.',
    text: 'A company three towns over replaced 2,000 support roles with your category of product. The public is deciding whether that is progress or menace.',
    options: [
      { id: 'reskilling', label: 'Fund a reskilling programme · $120K', detail: 'Reputation +8, easing regulatory pressure.', effect: 'reskilling' },
      { id: 'defend', label: 'Defend automation openly', detail: 'Reputation −5, but your base cheers.', effect: 'defendAutomation' },
      { id: 'silent', label: 'Say nothing', detail: 'Nothing happens. Nothing is forgotten either.', effect: 'silentAutomation' },
    ],
  },
  {
    id: 'regulation', type: 'regulation', weight: 3, cooldown: 100, requires: 'visible',
    title: 'A regulator wants to talk about deployments.',
    text: 'Lawmakers are drafting frontier-model reporting rules. Your legal team can comply quietly, contest the scope, or push the industry to act together.',
    options: [
      { id: 'comply', label: 'Comply and publish your safety work', detail: 'Cost $90K, reputation +5, fewer future incidents.', effect: 'comply' },
      { id: 'contest', label: 'Contest the scope', detail: 'Cost $45K, reputation −3, cheaper today.', effect: 'contest' },
      { id: 'coalition', label: 'Organise an industry response', detail: 'Cost $40K, slows rules for everyone including you.', effect: 'coalition' },
    ],
  },
  {
    id: 'breakthrough-offer', type: 'research', weight: 4, cooldown: 60, requires: 'researched',
    title: 'Your team found something they cannot explain yet.',
    text: 'An unusual evaluation result keeps surviving replication. It could be noise, a leak, or the next architecture.',
    options: [
      { id: 'double', label: 'Double down · $70K more compute', detail: 'Big knowledge gain if it is real. It might not be.', effect: 'doubleDown' },
      { id: 'document', label: 'Document it and move on', detail: 'Small knowledge gain, no risk.', effect: 'document' },
      { id: 'publish', label: 'Publish it for peers to check', detail: 'Reputation +7, rivals gain insight.', effect: 'publishFinding' },
    ],
  },
];

export const INCIDENT_TYPES = [
  { id: 'outage', title: 'A regional outage hit your service', severity: 0.6, cost: 40000, reputation: -6, churn: 0.02 },
  { id: 'hallucination', title: 'A confidently wrong answer went viral', severity: 0.9, cost: 12000, reputation: -9, churn: 0.03 },
  { id: 'breach', title: 'A credential leak exposed customer metadata', severity: 1.4, cost: 90000, reputation: -14, churn: 0.05 },
  { id: 'bias', title: 'A biased output triggered a public complaint cycle', severity: 1.1, cost: 30000, reputation: -11, churn: 0.02 },
];

export const SOCIAL_VOICES = [
  { role: 'Developer', handles: ['@shipitdev', '@latentpace', '@nullpointer'], color: '#c5bfdc' },
  { role: 'Researcher', handles: ['@scalinglaws', '@evalfirst', '@gradientnotes'], color: '#b3d5b7' },
  { role: 'Journalist', handles: ['@techcurrent', '@thefrontierbeat'], color: '#d9c9b5' },
  { role: 'Investor', handles: ['@marcusvc', '@captablekate'], color: '#bbd1c2' },
  { role: 'Customer', handles: ['@opsmanager', '@solofounder'], color: '#d8b2bb' },
  { role: 'General user', handles: ['@everydayai', '@casualuser'], color: '#c9d4a7' },
];

export const POST_TEMPLATES = {
  launch: ['{product} is live. Pricing at ${price}/month. Tell us what breaks.', 'New from {company}: {product}. The model behind it is the interesting part.', 'Ship it. {product} is available today.'],
  model: ['{model} published. Capability score {score}/100. Independent evaluations available.', 'We trained {model}. It plans. That changes what we can automate.', '{model} is out. Reliability {reliability}/100 — we are not hiding the number.'],
  research: ['New {field} results: our internal benchmarks moved meaningfully. Paper soon.', 'Research note: {field} is the bottleneck, not the dataset.', 'We published. Other labs will be faster now. That is the trade.'],
  rival: ['{rival} shipped. Benchmarks are real and the pricing is aggressive.', 'Word is {rival} is hiring aggressively for its frontier programme.', 'Another {rival} release. The gap between demos and deployments is shrinking.'],
  economy: ['Support desks are automating. Prices for the same work are falling fast.', 'Employment data came in weaker than expected. Nobody is celebrating.', 'Productivity is up and pay is flat. Ask economists which half of that lasts.', 'The AI index is stretched. Sentiment does not care about your runway.'],
  controversy: ['Another outage from {company}. Trust is a feature.', 'The layoffs at {industry} are not a rumour anymore.', 'Someone is going to regulate this. The only question is who first.'],
  praise: ['{product} actually saved my week. Genuinely.', 'Unpopular opinion: reliability beats benchmarks.', 'Small business here. Enterprise pricing is finally making sense.'],
};

/* ───────────────────────────── Tuning ───────────────────────────── */

export const TUNING = {
  baseOverhead: 180, deskUpkeepIncluded: 4, payrollCycle: 30, boardCycle: 90,
  orgCapacityBase: 6, orgCapacityPerHead: 7, orgPenaltyPerOverflow: 0.025,
  frontierDrift: 0.018, benchmarkCreep: 4, valuationRevenueMultiple: 7, knowledgeValue: 6500,
  ipoValuation: 20000000, minOwnership: 35, removalConfidence: 8, warnConfidence: 25,
  severanceMonths: 0.5, controlPremium: 1.2, integrationDays: 45, rivalAgiRate: 0.16,
};

export const DEPARTMENT_BY_ID = Object.fromEntries(DEPARTMENT_DEFS.map(d => [d.id, d]));
export const FIELD_BY_ID = Object.fromEntries(FIELDS.map(f => [f.id, f]));
export const PRODUCT_BY_ID = Object.fromEntries(PRODUCT_TYPES.map(p => [p.id, p]));
export const PRICING_BY_ID = Object.fromEntries(PRICING_MODELS.map(p => [p.id, p]));
export const FACILITY_BY_ID = Object.fromEntries(FACILITIES.map(f => [f.id, f]));
export const SPECIALIZATION_BY_ID = Object.fromEntries(SPECIALIZATIONS.map(s => [s.id, s]));
export const ROUND_BY_ID = Object.fromEntries(FUNDING_ROUNDS.map(r => [r.id, r]));
export const DEBT_BY_ID = Object.fromEntries(DEBT_FACILITIES.map(d => [d.id, d]));
export const SCENARIO_BY_ID = Object.fromEntries(SCENARIOS.map(s => [s.id, s]));

export const NAV = [
  ['overview', 'Overview', 'LayoutDashboard'], ['office', 'Office', 'Building2'], ['employees', 'People', 'Users'],
  ['research', 'Research', 'FlaskConical'], ['models', 'Models', 'Box'], ['products', 'Products', 'Layers'],
  ['finance', 'Finance', 'ChartNoAxesCombined'], ['investments', 'Investments', 'Landmark'], ['market', 'Market', 'Globe2'],
  ['economy', 'Economy', 'Activity'], ['social', 'Social', 'MessagesSquare'], ['agi', 'AGI race', 'Sparkles'], ['board', 'Board', 'BriefcaseBusiness'],
];

