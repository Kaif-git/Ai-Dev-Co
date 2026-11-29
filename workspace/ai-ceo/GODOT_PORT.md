# React → Godot porting guide

## Recommendation

Port the **simulation contract**, not the React component tree. Keep the daily tick and player commands independent of rendering. Use the React build as a reference client and balancing harness while implementing Godot scenes.

Do not begin with final character art. First reproduce the same starting state and commercial loop in Godot, then replace the office placeholder with a real 2D scene.

## Boundary already established

`src/simulation/engine.js` has no React, DOM, network or storage dependencies. Its public interface is:

```js
createGame(companyName) -> GameState
applyAction(state, { type, payload }) -> GameState
advanceDay(state) -> GameState
validSave(state) -> boolean
```

Selectors include `dailyRevenue`, `dailyCosts`, `runway`, `salaryTotal`, `computeUsed`, `modelScore`, `marketShare`, `agiCapabilities`, `agiProgress`, and `isAGI`.

Actions return new state. The UI never directly mutates company balances or progress. Presentation-only state (selected screen, zoom, speed, dialog visibility and visual likes) stays outside the simulation.

The engine uses a seeded integer PRNG stored in the save. Replaying the same commands and ticks from the same state produces the same result. `structuredClone` is the only browser/runtime convenience that needs a Godot equivalent.

## Save contract

- `version`: currently `3`; reject or migrate incompatible saves.
- `day`: zero-based elapsed simulation days; calendar epoch is January 4, 2027 UTC.
- `seed`, `serial`: deterministic randomness and unique ID counters.
- `cash`, `debt`, `ownership`, `valuation`, `confidence`, `reputation`: company state.
- `compute`, `computeOwned`, `marketing`, `officeDesks`: infrastructure and budgets.
- `employees`, `candidates`: individual staff records and available hires.
- `knowledge`: permanent research knowledge by field.
- `research`, `models`, `products`: lifecycle records with explicit statuses.
- `rivals`, `startups`: independent external entities and portfolio positions.
- `economy`, `history`, `ledger`, `monthly`, `statements`: world indicators and financial records.
- `feed`, `events`, `pendingEvent`: narrative state and blocking decisions.
- `milestones`, `raised`, `boardMeetings`, `lastBoard`, `nextRivalRelease`: progression gates.
- `outcome`: terminal victory/failure state, or null.
- `notice`: transient command feedback; may be omitted from long-term archival saves after presentation.

Use JSON-compatible dictionaries and arrays. Godot JSON may parse integer-valued numbers as floats; normalize IDs/counters and integer quantities at the save boundary. Do not serialize Nodes, Resources with executable code, or UI selection state.

## Proposed Godot structure

```text
res://
  simulation/
    game_state.gd          # Typed save schema / migration boundary
    simulation.gd          # apply_action, advance_day
    random.gd              # Exact seeded PRNG adapter
    systems/
      time_manager.gd
      company_manager.gd
      finance_manager.gd
      employee_manager.gd
      research_manager.gd
      model_manager.gd
      product_manager.gd
      market_manager.gd
      board_manager.gd
      economy_manager.gd
      event_manager.gd
  data/
    research_fields.tres
    product_categories.tres
    candidate_templates.tres
    competitor_templates.tres
    startup_templates.tres
  scenes/
    main.tscn
    ui/
      dashboard.tscn
      employees.tscn
      research.tscn
      models.tscn
      products.tscn
      finance.tscn
      decision_dialog.tscn
    office/
      office.tscn
      workstation.tscn
      employee_actor.tscn
      server_rack.tscn
  autoload/
    game_session.gd        # Owns state, dispatch, save/load
    simulation_clock.gd    # Owns real-time accumulation
```

Managers should operate on state, not find nodes or read UI controls. The session emits `state_changed`, `notice_requested`, and `decision_required` signals after a command or tick.

## Time and pause layers

Use two independent pause concepts:

1. **Player pause:** the time bar’s play/pause state.
2. **Blocking decision:** `pendingEvent` or `outcome` in simulation state.

A tick is allowed only when neither pause applies. A modal management form may suspend the clock without creating a simulation event. Preserve the React behavior where “next week” advances up to seven days and stops at the first blocking decision.

At 1×, accumulate two real seconds per simulated day. At 2× and 4×, divide that interval. Clamp long frame deltas and process a bounded number of catch-up ticks; do not simulate an unbounded backlog after a suspended browser or debugger pause.

## Office implementation

The current office is an inline SVG with a fixed desk layout and decorative movement. Replace it with:

- `Node2D` office root.
- Rectangular room polygons or TileMapLayer floors/walls.
- Desk, computer, plant and server scenes instantiated from data.
- `YSort`-equivalent ordering through Node2D y-sorting.
- Lightweight employee actors with navigation targets and simple idle/work states.
- Click/selection areas that emit employee IDs to the same management dialog.
- Optional Godot 2D lights after the layout and navigation work.

Keep employee simulation attributes independent from actor position. An employee moving to a meeting room must not change their department or salary. Workstation purchases change state first; the office view then instantiates the new desk.

For the first Godot milestone, use NavigationRegion2D/NavigationAgent2D only if free movement is needed. Simple interpolated desk-to-desk movement is enough to validate the management loop.

## Port order

### 1. Contract parity

- Define the save schema and content resources.
- Port the PRNG exactly: `seed = (seed * 1664525 + 1013904223) mod 2^32`.
- Port `createGame`, `advanceDay`, and the MVP commands.
- Compare daily cash, research progress, model capabilities, customers and rival state against JavaScript fixtures.
- Keep the same 30-day payroll and 90-day board cadence.

### 2. Management UI

- Dashboard, time controls, People, Research, Models, Products and Finance.
- Reuse the existing action names and validation messages.
- Bind controls to selectors; dispatch commands rather than editing balances.
- Add blocking decision dialogs and terminal outcome screens.
- Implement versioned local saves and explicit export/import.

### 3. Office scene

- Instantiate the fixed office from state.
- Add placeholder actors, selection and workstation purchasing.
- Introduce room placement and navigation only after the simulation is stable.

### 4. Wider world

- Port market, investments, social, board and AGI screens.
- Keep the assistant rule-based until the core game is fun.
- Add external AI only behind an optional adapter with deterministic fallback behavior.

### 5. Expand the GDD

- Independent rival AGI programs and intelligence uncertainty.
- Individual director agents, objectives and removal votes.
- Acquisition integration, subsidiary operations and public offerings.
- Hourly events, richer employee personalities and team structure.
- Calibrated automation and late-game economic consequences.
- Additional victory conditions and scenarios.

## Parity tests to carry over

Use `tests/engine.test.js` as the behavioral specification. At minimum, retain:

- No mutation of the previous state.
- Insufficient cash cannot create a hire or project.
- Compute reservations cannot exceed capacity.
- Completed research adds knowledge; completed training frees compute.
- Build → ready → launch → revenue → monthly payroll.
- Price changes affect revenue and subsequent adoption.
- Rivals progress without player commands.
- Board decisions stop ticks until resolved.
- Equity dilutes ownership; debt creates interest obligations.
- Stock sales cannot exceed owned shares.
- Bankruptcy and CEO removal stop the run.
- AGI requires breadth and reliability.
- Identical initial state and commands reproduce identical results.

## Asset strategy

The SVG office can be exported as reference art, but final Godot assets should be separate sprites/scenes with stable IDs. Keep collision, interaction and visual layers separate. Data definitions should reference asset IDs, not filesystem paths embedded in simulation logic.

The React prototype intentionally avoids final assets so balancing and interaction changes remain cheap.
