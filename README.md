# alchemy

Silkroad Alchemy Simulator — a dependency-free web app that simulates Silkroad Online style
item enhancement (alchemy).

## Running

Open `index.html` in a browser. No build step, no server required. The whole state
(inventory, storage, character buffs, rate tables, settings) is persisted in `localStorage`.
Only the current save format is supported. An incompatible browser save is discarded
on startup. Importing an incompatible save shows an error and leaves the active game unchanged.

Use **Reset everything** in the top bar to start a clean run. After confirmation, it stops
manual and automatic alchemy, removes the simulator's local save, clears the log and statistics,
and restores default rates, modifiers, buffs and settings. Unlike a first visit, a reset leaves
inventory and storage empty. Use **Settings → Export save** and copy the JSON first to keep a backup.

## Alchemy window

1. Click an item in the inventory — it is shown in the alchemy window and stays in its slot.
2. Click a Lucky Stone or Steady Stone and press **Enhance** to apply it: the stone is consumed
   and the item gains a lucky stack (up to 6) or the steady attribute.
3. Click an Elixir plus a Lucky Powder and press **Enhance** to make an enhancement attempt.
   Both are consumed together; an attempt is not possible without the powder.
4. One lucky stack is spent per attempt. Any positive stack count enables the same single Lucky
   bonus; extra stacks extend its duration, not its strength. The steady attribute stays on the item until a failure
   would have reduced its durability — then the attribute is burned instead.

Character buffs (Avatar, Premium, Job Suit) live on the **Character** tab and apply to every
attempt, manual or automatic.

## Containers

The inventory has 4 x 8 slots per page over 3 pages and does not stack gear; materials stack up
to 1,000,000 per stack. The storage has 6 x 5 slots per page over 5 pages and stacks everything,
including gear with the same level, lucky stacks, steady and durability state. Hovering a slot
shows a tooltip with the item stats. Page counts can be changed on the Settings tab.

## Rates

The **Enhancement Rates** tab holds a configurable table for +1 … +22 (success, vanish,
reset, and durability reduced), the modifier table
(lucky stone on/off, avatar, premium, job suit) and a cumulative calculated probability table
with **Show columns** display options. The section checkboxes only hide or show their columns;
later sections still include all preceding bonuses. Hover a section header to see its assumptions.
**Red** shows or hides durability-reduction
columns without changing any calculated rates or validation.

Base rates accept decimals from 0 to 100. Reset is `100 - success - vanish` and must be
positive unless success is exactly 100%. Success may not rise between successive levels;
vanish and durability reduction may not fall. Reset may fall as long as the combined reset
and vanish rate does not fall. Durability reduction is rolled only when the item resets to +0.

Destruction (Vanish) should be 0% when enhancing items currently at +0 through +4
(table rows +1 through +5). Nonzero rates show amber warnings with hover explanations
in both base and calculated tables. These are advisory only: rates are unchanged and
enhancement is not blocked.

Default success, vanish, and durability-reduction rates are a monotone fit to real-game
per-level observations (Trial 25 in `simulation-results-steady5-lucky9.md`), checked with
10,000-item runs with Steady on items at +5, Lucky on items at +9, and Avatar and Premium
active. All four global targets were within 2% on three seeds. The +4 to +5 attempt is not
guaranteed: with Avatar and Premium it succeeds 91.4% of the time and otherwise resets.
Use **Reset base rates and modifiers to defaults** in the Rate configuration section at the top
of the Enhancement Rates tab to restore both tables.

Invalid rows and fields are highlighted, not corrected. Until all base rows are valid,
manual and automatic enhancement attempts are blocked without consuming materials.
Calculated rates explicitly cap Success above 100% at 100% and Vanish below 0% at 0%,
after applying all modifiers; Reset is then derived from those capped rates. Capped
cells are subtly highlighted with the original value and adjustment on hover.
The same calculated rates are used during enhancement.

All combinations of Lucky on/off and character buffs must produce valid probabilities,
including inactive combinations and sections hidden by table filters. Any remaining error
blocks manual and automatic enhancement and stone application without consuming materials.
Calculated cells retain their values and highlight errors with explanations on hover;
the message above the table identifies the first invalid combination.

## Auto alchemy

For both Lucky and Steady, **minimum current item level** means the level already on the item.
Set either stone to **5** and Auto Alchemy skips it for **+4 to +5**, then applies it while
the item is **at +5, before attempting +6**. The rates and per-level statistics tables label
that attempt **+6**. Before each subsequent attempt at or above the minimum, Auto Alchemy
only tops up missing stacks. Set stacks to 0 or the minimum at or above the target to skip a stone.

Configure the target level and attempt speed. Each item is pushed until it reaches the target,
vanishes, or the session runs out of materials. With auto-refill enabled, materials are topped
up, finished items are stored once every item in the inventory has either vanished or reached
the target, and the inventory is refilled with fresh +0 items. Full per-session statistics and a
per-level breakdown are collected, plus a live log. The alchemy tab has the same statistics for
manual play with start / pause / reset recording controls.

Per level, **Red** counts durability losses and **Red prevention** counts losses absorbed by
Steady. Success, failure (reset), and destruction rates use all attempts at that level.
**Red Rate** and **Red Prevention Rate** use only failures and show 0.0% when there are none.

**Limit to (items)** stops auto alchemy when the statistics totals for vanished items plus
items that reached the target reach the limit. Existing statistics count, including across
stops and restarts; use **Reset stats** to start counting afresh. The default, **0**, is unlimited.
Failed attempts and intermediate successes do not count. Without auto-refill, the session
can run out of items or materials sooner; with auto-refill, normal refilling continues until
the limit is reached (subject to storage space and the auto-store setting).

For large runs, enable **Auto Alchemy → Timing → Fast Auto Alchemy (pause live views)**. This
saved checkbox takes effect immediately, even during a session. The same auto
controller uses the same item, stone, refill, and enhancement rules, but runs
actions in short batches without simulated delays or animations. The browser
can process **Stop** and settings changes between batches. Per-action logs and
live alchemy, inventory, and storage updates are skipped. Statistics and the
saved game update every 1,000 enhancement attempts and at the end, including a
partial final batch. Stopping or unchecking the box refreshes the views from
memory; unchecking restores the configured timing. Manual alchemy is unchanged.

## Parsing a bot log

`node tools/parse-sbot-alchemy-log.cjs [rawlog.txt] [-o alchemy-table.csv]` turns an SBot AutoAlchemy log
into a CSV table with one row per action (Current plus, Action, Outcome, New plus, Steady consumed) and checks
that every alchemy attempt line in the log ended up in the table. Elixir success is +1, fail resets
to +0, vanish destroys the item, Lucky/Steady never change the plus, and the plus of a newly chosen item is
taken from the first Elixir success the log shows for it. Cells the log cannot reveal are left empty.
Steady consumed is Yes on an Elixir attempt when the log shows the item's Steady being used up by it.
Without `-o` the table is written to `alchemy-table.csv` next to the log. Next to the table it also writes
`alchemy-table-summary.csv` (the name follows `-o`, e.g. `table.csv` gives `table-summary.csv`): every distinct
row once, with a Count column telling how often it occurs.

## Layout

- `index.html` — markup for all tabs
- `styles.css` — styling
- `icons/` — item, material and buff icons (Job Suit is still a placeholder SVG)
- `js/config.js` — constants, default rate tables and default settings
- `js/state.js` — state, containers (inventory / storage) and persistence
- `js/engine.js` — chance calculation, stone application and enhancement attempts
- `js/auto.js` — automatic alchemy session driver
- `js/ui.js` — rendering and event wiring
- `tools/parse-sbot-alchemy-log.cjs` — command-line parser for SBot alchemy logs (see above)
