# Steady on +5, Lucky on +9: 10,000-item calibration

**Run 11 is the historical calibration; Trial 25 in the real-game adjustment below is
the current default.** Run 11 used 10,000 fresh items, of which 9,806 vanished and 194
reached +14. No item lost durability in any run. Run 10 was the first trial within 10%.
The [earlier calibration](./simulation-results.md) used the stones one level later.

| Metric | Target per 10,000 | Run 10 | Run 10 diff. | Run 11 | Run 11 diff. |
|---|---:|---:|---:|---:|---:|
| Lucky stones | 15,130 | 14,997 | -0.88% | 14,997 | -0.88% |
| Steady stones | 18,740 | 17,388 | -7.21% | 18,481 | -1.38% |
| Elixirs | 192,450 | 187,074 | -2.79% | 187,074 | -2.79% |
| Items destroyed | 9,750 | 9,806 | +0.57% | 9,806 | +0.57% |

## Run 11 settings (historical)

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

## Real-game rate adjustment

The following fixed-rate trials compare the supplied real-game observations with
the defaults while keeping the four global targets within 3% where possible.
Each run used 10,000 fresh items, target +14, Avatar and Premium on, Steady from
current +5, Lucky from current +9, Lucky Powder on every attempt, auto-refill,
Fast Auto, and the same PRNG seed `20261213`. Rates were not changed during a run.
UI rows +1 through +5 stayed at 100% success / 0% vanish / 0% Red throughout.
In the rate vectors below, each entry is `success/vanish` for UI rows +6 through
+14 in order; rows +15 through +22 retained their Run 11 success/vanish values.
The Red vector is ordered as UI rows `+6 / +7 / +8 / +9–+12 / +13–+22`.

The targets per 10,000 were 15,130 Lucky Stones, 18,740 Steady Stones, 192,450
elixirs, and 9,750 destroyed items. Their integer ±3% bands (with destruction
capped at the 10,000-item limit) were 14,677–15,583; 18,178–19,302;
186,677–198,223; and 9,458–10,000, respectively. All runs used exactly 10,000
items attempted, and powders used equaled elixirs used. Items reaching +14 are
also recorded but were not a separately constrained fifth target.

| Trial | Base success/vanish, UI rows +6…+14 | Red vector | Destroyed | Reached +14 | Elixirs | Lucky | Steady |
|---:|---|---|---:|---:|---:|---:|---:|
| 0 (Run 11 baseline) | 76/20, 66/24, 57/27, 49/30, 43/34, 39/37, 34/40, 27/44, 17/48 | 70/70/70/80/90 | 9,806 | 194 | 187,074 | 14,997 | 18,481 |
| 1 | 76/20, 67/24, 58/27, 48/30, 42/34, 38/37, 33/40, 28/44, 18/48 | 70/70/70/80/90 | 9,813 | 187 | 187,931 | 14,889 | 18,542 |
| 2 | 76/19, 67/23, 58/26, 48/31, 42/35, 38/38, 33/41, 28/44, 18/48 | 65/75/85/85/95 | 9,800 | 200 | 193,327 | 15,327 | 19,710 |
| 3 | 76/19, 68/23, 59/26, 48/31, 42/35, 38/38, 33/41, 28/44, 18/48 | 65/70/70/80/90 | 9,805 | 195 | 191,027 | 15,442 | 18,647 |
| 4 | 76/18, 69/22, 60/25, 47/32, 41/36, 37/39, 32/42, 29/43, 19/47 | 65/70/70/80/90 | 9,803 | 197 | 197,177 | 15,809 | 19,105 |
| 5 | 76/18, 69/22, 60/25, 47/34, 41/36, 37/39, 32/42, 29/43, 19/47 | 65/70/70/80/90 | 9,806 | 194 | 192,409 | 15,450 | 18,716 |
| 6 | same as Trial 5 | 60/75/75/80/90 | 9,806 | 194 | 192,409 | 15,450 | 18,863 |
| 7 | same as Trial 5 | 59/76/76/81/91 | 9,806 | 194 | 192,409 | 15,450 | 18,941 |
| 8 | same as Trial 5 | 57/78/78/83/93 | 9,806 | 194 | 192,409 | 15,450 | 19,118 |
| 9 (selected in the first adjustment) | same as Trial 5 | 56/79/79/84/94 | 9,806 | 194 | 192,409 | 15,450 | 19,206 |
| 10 (not selected) | same as Trial 5 | 55/80/80/85/95 | 9,806 | 194 | 192,409 | 15,450 | 19,300 |

Trials 2 and 4 exceeded the ±3% Lucky or Steady upper bound; Trial 10's Steady
count was only two stones below the upper bound. Trial 9 was selected to retain
more margin while moving the Red schedule another point toward the observed
per-level failure/Steady-consumption behavior. Its four global metrics are all
within 3%: Lucky +2.12%, Steady +2.49%, elixirs -0.02%, and destroyed items +0.57%.

The selected defaults from the first adjustment (since superseded by Trial 25) were UI rows +1…+5 at `100/0/0`, then the following
`success/vanish/Red` values:

| UI row | +6 | +7 | +8 | +9 | +10 | +11 | +12 | +13 | +14 | +15…+22 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Success/vanish | 76/18 | 69/22 | 60/25 | 47/34 | 41/36 | 37/39 | 32/42 | 29/43 | 19/47 | 8/56, 6/63, 3/70, 1/77, 0/84, 0/91, 0/98, 0/99 |
| Red | 56 | 79 | 79 | 84 | 84 | 84 | 84 | 94 | 94 | 94 |

With Avatar and Premium on, and Lucky active from current +9, these are the
effective `success/reset/vanish` percentages beside the supplied real-game
observations:

| UI row | Effective rates | Observed rates | Observed attempts |
|---:|---:|---:|---:|
| +5 | 100/0/0 | 91.2/8.8/0 | 1,429 |
| +6 | 90/6/4 | 90.3/5.3/4.4 | 1,304 |
| +7 | 83/9/8 | 90.6/5.0/4.4 | 1,178 |
| +8 | 74/15/11 | 91.6/3.7/4.7 | 1,067 |
| +9 | 61/19/20 | 49.2/25.3/25.5 | 977 |
| +10 | 59/23/18 | 55.7/23.9/20.4 | 481 |
| +11 | 55/24/21 | 48.1/27.6/24.3 | 268 |
| +12 | 50/26/24 | 45.7/26.4/27.9 | 129 |
| +13 | 47/28/25 | 53.2/25.8/21.0 | 62 |
| +14 | 37/34/29 | 65.7/14.3/20.0 | 35 |

The data supplied for individual levels are not fully sequential (some outcome
totals do not equal the prior row's successes), and several later rows have small
sample counts. The monotone success/vanish constraints also prevent matching
every observed per-level rate independently. The selected schedule therefore
makes incremental changes, preserves valid progression, and prioritizes the
global targets over isolated row fits. The +4 to +5 row remained guaranteed at
100% in this first adjustment, despite the capture's failures there.

## Real-game adjustment including +4 to +5

The game's +4 → +5 attempt succeeds 1,303 / 1,429 = 91.2% of the time, with
the other 8.8% resetting and none vanishing. Trials 11–25 also adjust UI row +5 (current +4). They use the same setup,
seed, targets and ±3% bands as Trials 0–10. Vectors list `success/vanish` for UI rows
+5 through +14; where only some rows are listed, the rest match Trial 9.

| Trial | Changed rates | Red vector | Destroyed | Reached +14 | Elixirs | Lucky | Steady |
|---:|---|---|---:|---:|---:|---:|---:|
| 11 | UI +5 at 83/0 | as Trial 9 | 9,812 | 188 | 195,735 | 15,549 | 19,162 |
| 12 | UI +5 at 80/0 | as Trial 9 | 9,808 | 192 | 199,595 | 15,438 | 19,201 |
| 13 | UI +5 at 77/0 | as Trial 9 | 9,809 | 191 | 203,815 ✗ | 15,505 | 19,217 |
| 14 | Trial 13 + UI +7…+9 at 71/21, 63/24, 45/35 | as Trial 9 | 9,808 | 192 | 203,601 ✗ | 15,839 ✗ | 19,077 |
| 15 | Trial 13 + UI +7…+9 at 72/20, 64/23, 44/35 | as Trial 9 | 9,799 | 201 | 208,996 ✗ | 16,290 ✗ | 19,498 ✗ |
| 16 | Trial 13 + UI +7…+9 at 73/19, 66/22, 43/36 | as Trial 9 | 9,791 | 209 | 211,423 ✗ | 16,833 ✗ | 19,646 ✗ |
| 17 | 77/0, 76/18, 71/21, 64/23, 44/35, 40/37, 35/40, 31/43, 28/44, 19/47 | as Trial 9 | 9,824 | 176 | 205,085 ✗ | 15,507 | 19,224 |
| 18 | 77/0, 76/18, 73/20, 68/22, 42/37, 39/38, 34/41, 30/44, 28/45, 20/47 | as Trial 9 | 9,812 | 188 | 199,290 ✗ | 15,442 | 18,628 |
| 19 | 77/0, 76/18, 74/19, 72/20, 39/38, 37/38, 32/41, 29/45, 27/45, 20/47 | as Trial 9 | 9,831 | 169 | 204,256 ✗ | 15,372 | 19,034 |
| 20 | 77/0, 76/18, 76/18, 76/18, 36/39, 36/39, 30/42, 28/46, 26/46, 20/47 | as Trial 9 | 9,845 | 155 | 206,593 ✗ | 15,349 | 19,173 |
| 21 | 94.3/0, 76.2/18.1, 71/21.1, 64.2/23.4, 44.3/35.3, 39.8/36.8, 35.6/39.8, 31.9/42.2, 29.6/43, 22.1/46 | 43.5/83.1/83.1/86.8/86.8/86.8/87.5/95/95.5 | 9,799 | 201 | 192,366 | 15,631 ✗ | 19,264 |
| 22 | 88.6/0, 76.4/18.2, 72.9/20.2, 68.4/21.9, 41.6/36.6, 38.6/37.6, 34.2/40.7, 31.7/42.4, 30.2/42.9, 25.2/44.9 | 30.9/87.2/87.2/89.7/89.7/89.7/91/96/97 | 9,788 | 212 | 189,197 | 15,400 | 19,007 |
| 23 | 82.9/0, 76.6/18.3, 74.9/19.3, 72.6/20.3, 38.8/37.8, 37.3/38.3, 32.8/41.5, 31.6/42.6, 30.8/42.8, 28.3/43.8 | 18.3/91.2/91.2/92.5/92.5/92.5/94.5/97/98.5 | 9,781 | 219 | 192,975 | 15,553 | 19,130 |
| 24 | 77.2/0, 76.8/18.4, 76.8/18.4, 76.8/18.7, 36.1/39.1, 36.1/39.1, 31.4/42.3, 31.4/42.8, 31.4/42.8, 31.4/42.8 | 5.8/95.3/95.3/95.3/95.3/95.3/98/98/100 | 9,762 | 238 | 197,556 | 15,335 | 18,994 |
| **25 (selected)** | 77.4/0, 77.4/18.4, 77.4/18.4, 77.4/18.7, 36.1/39.1, 36.1/39.1, 31.4/42.3, 31.4/42.8, 31.4/42.8, 31.4/42.8 | 5.8/95.3/95.3/95.3/95.3/95.3/98/98/100 | 9,764 | 236 | 196,261 | 15,419 | 18,899 |

✗ marks a metric outside its ±3% band. Red vectors for Trials 21–25 are listed for UI
rows +6 through +14; rows +15…+22 repeat the +14 value. Success/vanish for rows +15…+22
are unchanged (8/56, 6/63, 3/70, 1/77, 0/84, 0/91, 0/98, 0/99).

**Findings.** Trials 11–13 show the cost of a non-guaranteed +4: each 8–9% reset
there sends an item back to +0, adding about 11,000 elixirs. Simply raising +6/+7
success (Trials 14–16) made it worse, because more items reach expensive high levels.
An exact Markov-chain model of the Auto controller (states: level and steady flag)
reproduced the simulator within about 1% and showed that the **observed rates alone
imply** 195,649 elixirs (+1.66%), 14,984 Lucky (-0.96%), 18,767 Steady (+0.14%) and
9,681 destroyed (-0.71%). The tension came from the monotone rules, not the game data.

Trials 21–24 therefore move from Trial 9 toward a weighted (by observed attempts)
monotone fit of the observed base rates, in 25% steps. Red was fitted the same way to the observed Steady burns per
reset. Trial 21 overshot Lucky; Trials 22–24 passed. Trial 24's elixirs (+2.65%,
expected +2.13%) left little margin. A small constrained search around the fit
found Trial 25: it raises current +4…+7 success by at most 0.6 points. That keeps every expected global within 1%
(elixirs +0.82%, Lucky +0.90%, Steady -0.14%, destroyed +0.05%).

Trial 25 on two more seeds, not tuned on:

| Seed | Lucky | Steady | Elixirs | Destroyed | At +14 |
|---:|---:|---:|---:|---:|---:|
| 20261213 | 15,419 (+1.91%) | 18,899 (+0.85%) | 196,261 (+1.98%) | 9,764 (+0.14%) | 236 |
| 1 | 15,243 (+0.75%) | 18,769 (+0.15%) | 194,855 (+1.25%) | 9,749 (-0.01%) | 251 |
| 424242 | 15,254 (+0.82%) | 18,764 (+0.13%) | 194,576 (+1.10%) | 9,758 (+0.08%) | 242 |

Selected defaults (Trial 25):

| UI row | +1…+4 | +5 | +6 | +7 | +8 | +9 | +10 | +11 | +12 | +13 | +14 | +15…+22 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Success/vanish | 100/0 | 77.4/0 | 77.4/18.4 | 77.4/18.4 | 77.4/18.7 | 36.1/39.1 | 36.1/39.1 | 31.4/42.3 | 31.4/42.8 | 31.4/42.8 | 31.4/42.8 | unchanged |
| Red | 0 | 0 | 5.8 | 95.3 | 95.3 | 95.3 | 95.3 | 95.3 | 98 | 98 | 100 | 100 |

Effective `success/reset/vanish` with Avatar, Premium and (from current +9) Lucky, versus observed
and the seeded Trial 25 run (`S/F/V`, per attempt):

| UI row | Effective | Observed | Trial 25 simulated |
|---:|---:|---:|---:|
| +5 | 91.4/8.6/0 | 91.2/8.8/0 | 91.4/8.6/0.0 |
| +6 | 91.4/4.2/4.4 | 90.3/5.3/4.4 | 91.5/4.3/4.2 |
| +7 | 91.4/4.2/4.4 | 90.6/5.0/4.4 | 91.5/4.4/4.1 |
| +8 | 91.4/3.9/4.7 | 91.6/3.7/4.7 | 91.6/3.7/4.7 |
| +9 | 50.1/24.8/25.1 | 49.2/25.3/25.5 | 50.3/25.2/24.4 |
| +10 | 54.1/24.8/21.1 | 55.7/23.9/20.4 | 53.1/24.7/22.1 |
| +11 | 49.4/26.3/24.3 | 48.1/27.6/24.3 | 49.2/26.5/24.3 |
| +12 | 49.4/25.8/24.8 | 45.7/26.4/27.9 | 48.8/26.0/25.2 |
| +13 | 49.4/25.8/24.8 | 53.2/25.8/21.0 | 51.1/24.1/24.7 |
| +14 | 49.4/25.8/24.8 | 65.7/14.3/20.0 | 46.6/27.5/25.9 |

Attempt-weighted mean absolute error against the observations, from the +4 → +5 row upward:

| Schedule | Success | Reset | Vanish | Steady burn per reset |
|---|---:|---:|---:|---:|
| Trial 9 | 8.31 pp | 5.58 pp | 2.87 pp | 13.50 pp |
| Trial 25 | 0.88 pp | 0.66 pp | 0.23 pp | 1.44 pp |

The real game has a sharp step between attempting +8 and +9 (success about 91% → 49%).
The monotone fit keeps it rather than smoothing it away. Rows +12 to +14 (UI) share one success/vanish
value because their small observed samples (129, 62 and 35 attempts) are not monotone. The Red
jump from 5.8% (UI +6) to 95.3% (UI +7) follows the capture, where only 4 of 69 resets
from +5 consumed the Steady Stone.
