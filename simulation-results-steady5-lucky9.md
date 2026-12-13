# Steady on +5, Lucky on +9: 10,000-item calibration

**Run 11 meets all four targets within 5% and is the current default.** Of
10,000 fresh items, 9,806 vanished and 194 reached +14. No item lost durability in any run.
Run 10 was the first trial within 10%. The [earlier calibration](./simulation-results.md)
used the stones one level later.

| Metric | Target per 10,000 | Run 10 | Run 10 diff. | Run 11 | Run 11 diff. |
|---|---:|---:|---:|---:|---:|
| Lucky stones | 15,130 | 14,997 | -0.88% | 14,997 | -0.88% |
| Steady stones | 18,740 | 17,388 | -7.21% | 18,481 | -1.38% |
| Elixirs | 192,450 | 187,074 | -2.79% | 187,074 | -2.79% |
| Items destroyed | 9,750 | 9,806 | +0.57% | 9,806 | +0.57% |

## Winning settings (Run 11)

Auto Alchemy: target +14; maintain one steady on items **already at +5** (before
attempting +6) and one lucky on items **already at +9** (before attempting +10).
Avatar and Premium on, Job Suit off, stock modifiers. One Lucky Powder per elixir.
Auto-store and auto-refill on; refill 10 fresh items or 100 materials at a time.

Percentages below are in the order shown in the UI. **Base** is what to enter;
**effective** includes the equipped buffs and, starting at current +9, Lucky.
**Red** is the chance of a durability-loss roll *given a reset*, before the steady
stack absorbs it. It is not the chance of actually damaging a protected item.

| Attempted level (UI row) | Current item | Base success % | Base vanish % | Red % | Effective success % | Effective vanish % | Effective reset % |
|---|---|---:|---:|---:|---:|---:|---:|
| +1 to +5 | +0 to +4 | 100 | 0 | 0 | 100 | 0 | 0 |
| +6 | +5 | 76 | 20 | 70 | 90 | 6 | 4 |
| +7 | +6 | 66 | 24 | 70 | 80 | 10 | 10 |
| +8 | +7 | 57 | 27 | 70 | 71 | 13 | 16 |
| +9 | +8 | 49 | 30 | 80 | 63 | 16 | 21 |
| +10 | +9 | 43 | 34 | 80 | 61 | 16 | 23 |
| +11 | +10 | 39 | 37 | 80 | 57 | 19 | 24 |
| +12 | +11 | 34 | 40 | 80 | 52 | 22 | 26 |
| +13 | +12 | 27 | 44 | 90 | 45 | 26 | 29 |
| +14 | +13 | 17 | 48 | 90 | 35 | 30 | 35 |

UI rows **+15 through +22** are never attempted here. In ascending order their
base success rates are `8, 6, 3, 1, 0, 0, 0, 0`; vanish rates are
`56, 63, 70, 77, 84, 91, 98, 99`. Set Red to **90%** on all eight so it does not
decrease after row +14.

## How runs were compared

Each run used the browser's Fast Auto Alchemy controller, with a fresh inventory,
zeroed stats and a native limit of 10,000 completed items. Rates were validated
before starting and verified unchanged at completion. Every run used as many
powders as elixirs; lucky usage matched the sum of attempts from current +9 to
+13. Saved stats matched memory. For scale, the user's already-completed run
with the stock rates showed 26,948 lucky, 11,969 steady, 198,771 elixirs,
9,728 destroyed and 272 at target. It is not counted as a calibration trial.

The ten trials used a common random sequence to isolate the effect of rate edits:
reset unsigned 32-bit `x = 20261213` before each run, then use
`x = (Math.imul(x, 1664525) + 1013904223) >>> 0; roll = x / 4294967296`.
This was confined to the isolated experiment; ordinary browser runs remain random.
As a check independent of that seed, Run 10's probabilities imply approximately
15,177 lucky, 17,395 steady, 187,794 elixirs and 9,805 destructions per 10,000.
These are expectations, not an extra measured run.

### Fixed success / vanish schedules used below

Each cell is **base success / base vanish**, in percent. Outside the listed rows,
all five schedules use the same success and vanish rates as the winning settings.
With the specified buffs add 14 percentage points to success and subtract 14
from vanish; from current +9 use 18 instead. Cap success at 100 and floor
vanish at zero. Reset is the remainder.

| Current item | A: stock | B | C | D | E: frozen |
|---|---:|---:|---:|---:|---:|
| +5 | 79.8 / 19.2 | 78.9 / 19.4 | 77.9 / 19.6 | 77 / 19.8 | 76 / 20 |
| +6 | 72.9 / 21.3 | 71.2 / 22 | 69.5 / 22.7 | 67.7 / 23.3 | 66 / 24 |
| +7 | 67.6 / 23.3 | 64.9 / 24.2 | 62.3 / 25.2 | 59.7 / 26.1 | 57 / 27 |
| +8 | 63 / 25.4 | 59.5 / 26.6 | 56 / 27.7 | 52.5 / 28.9 | 49 / 30 |
| +9 | 56.7 / 27.4 | 53.3 / 30.6 | 49.9 / 31.7 | 46.4 / 32.9 | 43 / 34 |
| +10 | 44.9 / 34.4 | 43.4 / 35.1 | 42 / 35.7 | 40.5 / 36.4 | 39 / 37 |
| +11 | 34.2 / 38.4 | 34.2 / 38.8 | 34.1 / 39.2 | 34.1 / 39.6 | 34 / 40 |
| +12 | 21.7 / 43.1 | 23 / 43.3 | 24.4 / 43.6 | 25.7 / 43.8 | 27 / 44 |
| +13 | 8.6 / 47.7 | 10.7 / 47.8 | 12.8 / 47.9 | 14.9 / 47.9 | 17 / 48 |

For each trial below the **Red triplet** lists percentages at current levels
`+5..+7 / +8..+11 / +12..+13`. Current +0..+4 always have 0% Red. Beyond +13,
use the greater of the stock Red and the preceding row's Red; the eight stock
values there are `30, 30, 40, 40, 50, 50, 50, 50`.

### Run 1 - corrected-threshold baseline

**A; Red 10/20/30.** Lucky 26,713; steady 11,950; elixirs 199,876;
9,738 destroyed, 262 at +14, 10,567 resets. Elixirs and destructions already
passed. Lucky needed to come down; steady needed to go up.

### Run 2 - reduce entry into the lucky levels

**B; Red 10/20/30.** Lucky 23,261; steady 11,906; elixirs 195,978;
9,769 destroyed, 231 at +14, 10,700 resets. Lower intermediate success meant
fewer items reached +9; modest vanish increases kept the extra retries from
inflating elixirs. At the +9 threshold, base vanish increased enough to offset
the new Lucky bonus. Slightly higher success at +12/+13 helped preserve finishes.

### Run 3 - continue the same adjustment

**C; Red 10/20/30.** Lucky 20,162; steady 11,902; elixirs 191,652;
9,771 destroyed, 229 at +14, 10,718 resets. Both previously passing targets held.

### Run 4 - approach the lucky band

**D; Red 10/20/30.** Lucky 17,090; steady 11,824; elixirs 187,428;
9,803 destroyed, 197 at +14, 10,771 resets. Lucky was still above its upper
limit of 16,643, so one more step was warranted.

### Run 5 - lock lucky, elixirs and destructions

**E; Red 10/20/30.** Lucky 14,997; steady 11,852; elixirs 187,074;
9,806 destroyed, 194 at +14, 11,149 resets. Freeze success and vanish here.
On the next trials, only Red changes: more resets spend the equipped steady,
so more replacement stones are needed when the item returns to +5. Red does
not choose success, vanish or reset.

### Run 6 - raise steady replacement probability

**E; Red 20/30/40.** Lucky 14,997; steady 12,963; elixirs 187,074;
9,806 destroyed, 194 at +14, 11,149 resets. The other three metrics did not move.

### Run 7 - second steady step

**E; Red 30/40/50.** Lucky 14,997; steady 14,107; elixirs 187,074;
9,806 destroyed, 194 at +14, 11,149 resets.

### Run 8 - third steady step

**E; Red 40/50/60.** Lucky 14,997; steady 15,178; elixirs 187,074;
9,806 destroyed, 194 at +14, 11,149 resets.

### Run 9 - fourth steady step

**E; Red 50/60/70.** Lucky 14,997; steady 16,273; elixirs 187,074;
9,806 destroyed, 194 at +14, 11,149 resets. Steady was still below 16,866.

### Run 10 - all four pass within 10%

**E; Red 60/70/80.** Lucky 14,997; steady 17,388; elixirs and powders 187,074;
9,806 destroyed, 194 at +14, 11,149 resets and **zero unabsorbed durability
reductions**. This was the first trial within 10%; steady was still outside 5%
(lower limit 17,803).

### Run 11 - all four pass within 5%; stop

**E; Red 70/80/90.** Lucky 14,997 (-0.88%); steady 18,481 (-1.38%); elixirs
and powders 187,074 (-2.79%); 9,806 destroyed (+0.57%), 194 at +14,
11,149 resets, zero unabsorbed durability reductions. Only Red changed, so the
other three metrics are identical to Run 10. Run on the same Fast Auto controller
in a headless Node harness; the harness reproduced Run 10 exactly before this
trial. For comparison, Red 75/85/95 gave 19,096 steady and 80/90/100 gave
19,635; 70/80/90 is closest to target and was chosen.

Two extra 10,000-item checks with other seeds and the Run 11 rates, not tuned on:

| Seed | Lucky | Steady | Elixirs | Destroyed | At +14 |
|---:|---:|---:|---:|---:|---:|
| 1 | 15,101 (-0.19%) | 18,433 (-1.64%) | 186,356 (-3.17%) | 9,773 (+0.24%) | 227 |
| 424242 | 15,357 (+1.50%) | 18,531 (-1.12%) | 188,037 (-2.29%) | 9,800 (+0.51%) | 200 |
