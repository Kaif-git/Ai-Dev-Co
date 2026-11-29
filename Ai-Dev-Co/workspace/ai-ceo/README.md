# AI CEO — The Race to AGI

A playable React systems prototype for the supplied GDD. Built to test the management loop before investing in Godot scenes or final assets.

**This is an MVP, not the complete GDD.** The focus is a coherent, testable company simulation with a polished management interface. Advanced systems are represented by lightweight mechanics or explicitly identified as future work.

## Run

Requires Node.js 20.19+ (Node 22 recommended).

```sh
npm install
npm run dev -- --port 5173
```

Open the local URL printed by Vite. The development server binds to `0.0.0.0` and accepts the workspace preview host.

```sh
npm run build       # Production build
npm run preview     # Serve the production build
npm test            # Deterministic simulation tests
node tests/browser.mjs  # Browser integration test; dev server must be running
```

The browser test uses Playwright Chromium. If needed, install it with `npx playwright install --with-deps chromium`. Set `APP_URL` to test a different server.

## First playthrough

1. You start with **$850K**, four employees, 160 compute units, an active reasoning project, and the ready-to-use **Atlas 0.1** model.
2. Open **People → Candidates**. Hire a researcher or engineer. Open a team member’s card to change departments, promote, or train them.
3. Open **Products → Build a product**. Choose AI chatbot, Atlas 0.1, and a $20 monthly price. Development costs $20K and takes roughly five days.
4. Use **Week** in the time bar to advance. Resolve any decision that appears. When the product is ready, click **Launch product**.
5. Let time run. Watch customers, daily revenue, cash, and runway. Adjust pricing and the monthly marketing budget.
6. Complete research, then train a stronger model. Compute is reserved while research or training is active and released on completion or cancellation.
7. Keep enough cash for payroll. Consider the one available seed extension or venture debt draw in **Finance → Capital & ownership**.
8. Watch rival releases, invest in startups or public shares, and manage public reputation.
9. Work toward the AGI capability thresholds while keeping the board on your side.

The initial model can be used immediately; publishing the model itself is optional. A model release and a commercial product launch are separate decisions.

## Implemented systems

| Area | Prototype behavior |
|---|---|
| Time | Daily deterministic ticks; pause, 1×/2×/4×, next day, next week; major decisions pause time |
| Company | Cash, ownership, valuation, reputation, compute, employees, milestones |
| People | Eight candidates; hiring fees, monthly salaries, department assignment, promotions, training, severance, morale |
| Office | Replaceable inline SVG pseudo-isometric office; animated placeholders; employee selection; extra workstations; GPU expansion |
| Research | Ten fields; teams, upfront budgets, compute reservations, progress, breakthroughs, IP policy, cancellation |
| Models | Training budgets, specialization, duration, capability generation, independent evaluations, public releases |
| Products | Five categories; model-dependent quality; development; launch; subscriptions; pricing; adoption, churn, satisfaction; retirement |
| Finance | Daily revenue and operating costs; monthly payroll and interest; statements; transaction ledger; equity and debt financing |
| Competitors | Two autonomous rivals; cash flow, adoption, capability updates, releases, fundraising, public stock prices |
| Investments | Three evolving startups; minority stakes, failures, acquisitions, control premiums, strategic perks; public share trading |
| Board | Quarterly reviews, confidence, strategic commitments, CEO removal; illustrative director profiles |
| Social | Locally generated industry posts; CEO announcements; reputation effects; visual like interactions |
| Economy | Lightweight automation, productivity, employment and sentiment indicators |
| AGI | Eight capability requirements; strongest completed model assessment; player technological victory |
| Assistant | Transparent, deterministic financial/strategy hints; no external AI API |
| Persistence | Automatic browser save; JSON export/import; new-company flow |
| UX | Twelve screens, responsive navigation, keyboard time control, focus-trapped dialogs, reduced-motion support |

## Important rules

- Simulation starts January 4, 2027. A month is 30 simulation days; a board quarter is 90 days.
- At 1×, one day takes two real seconds. Opening a management dialog pauses automatic time; manual stepping remains available when no decision is pending.
- Salaries are charged every 30 days. The financial run rate includes accrued payroll so runway is not overstated.
- Revenue, compute, office and marketing costs accrue daily. One-off research, training, product, hardware, recruiting and investment costs are charged immediately.
- Research improves permanent knowledge. Training converts that knowledge into capabilities when training completes. Safety research maps to reliability; agents research maps to autonomy; cross-domain knowledge determines generalization.
- Product quality comes from model capability. Adoption also depends on price, marketing, reputation, sales skill and competitive pressure.
- Owned compute costs $1.50/unit/day; cloud compute costs $4/unit/day. Both provide equivalent simulation capacity.
- Equity funding sells 15 percentage points for $500K. Debt provides $250K at 0.8% monthly interest. Only one fundraising action is available per prototype run.
- Bankruptcy or board confidence at 5% or below ends the run.
- Player AGI requires seven core capabilities at 85+ and reliability at 75+. This is a game-design threshold, not a scientific definition of AGI.

## Deliberate MVP limits

- No free-form room construction, pathfinding, collision or real office lighting. The SVG office is a visual stand-in.
- No hourly simulation, real social network, external language model or live market data.
- No rival AGI victory, full hidden-information model, public offering, dividends, acquisition integration, executive succession or detailed debt amortization.
- Finance, HR and Legal assignments exist, but their specialist effects are not yet modeled. Marketing and Sales use department-average skill, including a small baseline contribution when empty.
- Director confidence is derived from company performance, not independent voting agents. Board objectives are fixed prototype objectives.
- Product pricing is a simplified monthly-equivalent subscription, including API and enterprise categories. Free products have no advertising revenue yet.
- Startup perks are immediate; integration costs and acquired staff are future work.
- Economic effects are illustrative, not calibrated forecasts. Late-game economic instability is not simulated.
- Financial victory, market victory and legacy victory are not separate end states yet.
- Balancing is provisional. The goal is to expose interesting trade-offs, not claim a finished economy.

## Project structure

```text
src/
  simulation/
    data.js          # Content definitions, formatting, constants
    engine.js        # Pure state transitions and simulation rules
  components/
    ui.jsx           # Shared controls, icons, dialogs, badges
    Office.jsx       # Replaceable SVG office presentation
    Charts.jsx       # Recharts visualizations
    Dialogs.jsx      # Management forms and decision dialogs
  pages/
    Overview.jsx
    Company.jsx      # People, office, finance
    Technology.jsx   # Research, models, products
    World.jsx        # Market, investments, social, AGI, board
  App.jsx            # Navigation, time controls, persistence, shell
  styles.css         # Responsive visual system
 tests/
  engine.test.js     # Node simulation tests
  browser.mjs        # End-to-end MVP and responsive smoke test
```

See **GODOT_PORT.md** for the engine boundary, save contract and proposed Godot architecture.

## Validation

The simulation tests cover immutability, hiring constraints, research, training, the full commercial loop, pricing, payroll, autonomous rivals, board pauses, financing, acquisitions, trading, bankruptcy, AGI requirements, deterministic replay and saves.

The browser test exercises the MVP through real UI interactions, checks all twelve screens at desktop and mobile widths, and verifies persistence, time controls, dialogs and the assistant. It fails on browser runtime errors.

No backend, account, API key or paid service is required. Fonts use system fallbacks; all office art is inline SVG. Game state stays in the browser unless exported by the player.
