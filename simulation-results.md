# Alchemy Simulation Runs

For the corrected stone thresholds, see [Steady on +5, Lucky on +9: 10,000-item calibration](./simulation-results-steady5-lucky9.md).

Target: +14. Each completed run processes 1,000 items using Auto Alchemy auto-refill.
Lucky Powder is consumed on every enhancement attempt. Avatar and Premium are enabled;
Job Suit is disabled. In these runs, "steady from +6" means on an item already at +6,
before attempting +7; "lucky from +10" means on an item already at +10, before attempting +11.
Both thresholds are inclusive. Rates in the tables are chances when attempting from the
listed level to the next level. Effective chances include character buffs and lucky stones. Configured base
rates are shown as saved in the Enhancement Rates table.

Run 1 predates the additional requirement that success from +0 through +4 remain 100%.
It is retained below as historical data but is not compliant. Run 2 met the destruction
goal; Run 3 also meets the subsequently added elixir-consumption goal.

## Simulation Run 1 (superseded)

- **Outcome:** 972 destroyed / 1,000 items (goal range: 970-980; achieved).
- **Status:** Not compliant with the subsequently clarified +0 through +4 success-rate
  requirement.
- **Target reached:** 28 items.
- **Auto Alchemy settings:** target +14; steady x1 from +6; lucky x1 from +10;
  auto-store on; auto-refill on with 10 items per refill; 0 ms action delay;
  1 ms enhancement time.
- **Character:** Avatar and Premium enabled; Job Suit disabled.
- **Run stability:** Rates remained fixed for the full run. An inherited stop-at-500
  condition paused the session after 501 destructions; the run resumed with the same
  rates and settings. The Auto Alchemy `itemsAttempted` counter is 1,001 after that
  resume, while 1,000 total items were introduced and resolved (972 destroyed + 28
  reached target).

| From | Base success | Base destruction | Effective success | Effective destruction |
|---:|---:|---:|---:|---:|
| +0 | 81% | 15% | 95% | 1% |
| +1 | 80% | 15.5% | 94% | 1.5% |
| +2 | 79% | 16% | 93% | 2% |
| +3 | 78% | 16.5% | 92% | 2.5% |
| +4 | 75% | 19% | 89% | 5% |
| +5 | 72% | 22% | 86% | 8% |
| +6 | 69% | 25% | 83% | 11% |
| +7 | 66% | 29% | 80% | 15% |
| +8 | 63% | 33% | 77% | 19% |
| +9 | 59% | 37% | 73% | 23% |
| +10 | 51% | 49% | 69% | 30% |
| +11 | 43% | 58% | 61% | 38% |
| +12 | 32% | 67% | 50% | 49% |
| +13 | 21% | 76% | 39% | 58% |
| +14 | 17% | 80% | 35% | 62% |
| +15 | 12% | 84% | 30% | 66% |
| +16 | 8% | 88% | 26% | 70% |
| +17 | 4% | 92% | 22% | 74% |
| +18 | 0% | 96% | 18% | 78% |
| +19 | 0% | 98% | 18% | 80% |
| +20 | 0% | 99% | 18% | 81% |
| +21 | 0% | 99% | 18% | 81% |

Levels +14 and above were configured but not attempted because the target was +14.
Both configured and effective success rates are non-increasing; both destruction
rate sequences are non-decreasing.

| Statistic | Result |
|---|---:|
| Total items introduced | 1,000 |
| Items attempted (Auto Alchemy counter) | 1,001 |
| Items destroyed | 972 |
| Items reached +14 | 28 |
| Enhancement attempts | 11,293 |
| Success outcomes | 9,787 |
| Failure outcomes | 534 |
| Elixirs consumed | 11,293 |
| Lucky Powder consumed | 11,293 |
| Lucky Stones consumed | 769 |
| Steady Stones consumed | 802 |
| Durability reductions | 6 |
| Elapsed time | 4m 48s |

## Simulation Run 2

- **Outcome:** 980 destroyed / 1,000 items (goal range: 970-980; achieved).
- **Target reached:** 20 items.
- **Rate constraints:** Success is 100% from +0 through +4; success at +5 is 84%
  effective (70% configured base), within the allowed 50-100% range. The configured
  and effective success sequences are non-increasing, and both destruction sequences
  are non-decreasing.
- **Auto Alchemy settings:** target +14; steady x1 from +6; lucky x1 from +10;
  auto-store on; auto-refill on with 10 items per refill; 0 ms action delay;
  1 ms enhancement time.
- **Character:** Avatar and Premium enabled; Job Suit disabled.
- **Rate stability:** The rate table was set before the run and remained unchanged
  throughout.

| From | Base success | Base destruction | Effective success | Effective destruction |
|---:|---:|---:|---:|---:|
| +0 | 100% | 0% | 100% | 0% |
| +1 | 100% | 0% | 100% | 0% |
| +2 | 100% | 0% | 100% | 0% |
| +3 | 100% | 0% | 100% | 0% |
| +4 | 100% | 0% | 100% | 0% |
| +5 | 70% | 24% | 84% | 10% |
| +6 | 67% | 28% | 81% | 14% |
| +7 | 64% | 32% | 78% | 18% |
| +8 | 61% | 36% | 75% | 22% |
| +9 | 57% | 40% | 71% | 26% |
| +10 | 47% | 50% | 65% | 32% |
| +11 | 39% | 58% | 57% | 40% |
| +12 | 29% | 67% | 47% | 49% |
| +13 | 19% | 76% | 37% | 58% |
| +14 | 15% | 80% | 33% | 62% |
| +15 | 11% | 84% | 29% | 66% |
| +16 | 7% | 88% | 25% | 70% |
| +17 | 3% | 92% | 21% | 74% |
| +18 | 0% | 96% | 18% | 78% |
| +19 | 0% | 98% | 18% | 80% |
| +20 | 0% | 99% | 18% | 81% |
| +21 | 0% | 99% | 18% | 81% |

Levels +14 and above were configured but not attempted because the target was +14.

| Statistic | Result |
|---|---:|
| Total items introduced | 1,000 |
| Items attempted | 1,000 |
| Items destroyed | 980 |
| Items reached +14 | 20 |
| Enhancement attempts | 10,891 |
| Success outcomes | 9,700 |
| Failure outcomes | 211 |
| Elixirs consumed | 10,891 |
| Lucky Powder consumed | 10,891 |
| Lucky Stones consumed | 715 |
| Steady Stones consumed | 909 |
| Durability reductions | 8 |
| Elapsed time | 4m 22s |

## Simulation Run 3

- **Goals:** 17,000-19,000 elixirs consumed and 970-980 items destroyed, out of
  1,000 starting +0 items.
- **Outcome:** Both goals achieved on the first candidate for the new elixir goal:
  **18,189 elixirs consumed and 978 items destroyed**, with 22 items reaching +14.
- **Method:** Lower destruction chances to allow more failure-and-retry cycles;
  gently reduce success chances above +4 to preserve approximately 97.5% terminal
  destruction. A calculation before the run predicts 18,043 elixirs and 974.9
  destroyed items per 1,000 items; these are expectations, not measured results.
- **Auto Alchemy settings:** target +14; steady x1 from +6; lucky x1 from +10;
  auto-store on; auto-refill on with 10 items per refill; 0 ms action delay;
  1 ms enhancement time.
- **Character:** Avatar and Premium enabled; Job Suit disabled. Every enhancement
  attempt consumes one elixir and one Lucky Powder.
- **Rate stability:** All rates were configured before starting. Neither rates nor
  random outcomes are adjusted during the run.
- **Timing:** The browser initially throttled the hidden tab, completing only four
  attempts in about ten minutes. Focus emulation made the page visible so the same
  run could continue normally, without changing its rates or simulation logic.

| From | Base success | Base destruction | Effective success | Effective failure | Effective destruction |
|---:|---:|---:|---:|---:|---:|
| +0 | 100% | 0% | 100% | 0% | 0% |
| +1 | 100% | 0% | 100% | 0% | 0% |
| +2 | 100% | 0% | 100% | 0% | 0% |
| +3 | 100% | 0% | 100% | 0% | 0% |
| +4 | 100% | 0% | 100% | 0% | 0% |
| +5 | 69.6% | 20.4% | 83.6% | 10% | 6.4% |
| +6 | 66.1% | 22.9% | 80.1% | 11% | 8.9% |
| +7 | 62.7% | 25.4% | 76.7% | 11.9% | 11.4% |
| +8 | 59.2% | 28% | 73.2% | 12.8% | 14% |
| +9 | 54.8% | 30.5% | 68.8% | 14.7% | 16.5% |
| +10 | 44.3% | 38.3% | 62.3% | 17.4% | 20.3% |
| +11 | 35.9% | 43.4% | 53.9% | 20.7% | 25.4% |
| +12 | 25.4% | 49.1% | 43.4% | 25.5% | 31.1% |
| +13 | 15% | 54.8% | 33% | 30.2% | 36.8% |
| +14 | 15% | 80% | 33% | 5% | 62% |
| +15 | 11% | 84% | 29% | 5% | 66% |
| +16 | 7% | 88% | 25% | 5% | 70% |
| +17 | 3% | 92% | 21% | 5% | 74% |
| +18 | 0% | 96% | 18% | 4% | 78% |
| +19 | 0% | 98% | 18% | 2% | 80% |
| +20 | 0% | 99% | 18% | 1% | 81% |
| +21 | 0% | 99% | 18% | 1% | 81% |

The configured and effective success sequences are non-increasing, and both
destruction sequences are non-decreasing. Levels +14 and above retain Run 2's
settings but are not attempted with a target of +14.

| Statistic | Result |
|---|---:|
| Total items introduced | 1,000 |
| Items attempted | 1,000 |
| Items destroyed | 978 |
| Items reached +14 | 22 |
| Unfinished items remaining | 0 |
| Enhancement attempts | 18,189 |
| Success outcomes | 16,171 |
| Failure outcomes | 1,040 |
| Elixirs consumed | 18,189 |
| Lucky Powder consumed | 18,189 |
| Lucky Stones consumed | 1,094 |
| Steady Stones consumed | 1,042 |
| Durability reductions | 8 |
| Elapsed time (including hidden-tab throttling) | 17m 12s |

The saved rate table was checked against its pre-run snapshot and remained unchanged.
All 1,000 items resolved: 978 destroyed + 22 at target. The five guaranteed-success
levels each recorded 2,040 successes and zero failures or destructions.

## Simulation Run 4

- **Goals:** 1,400-1,600 lucky stones, 17,000-19,000 elixirs, and 970-980 items
  destroyed per 1,000 starting +0 items.
- **Outcome:** All three goals achieved on the first candidate for the new
  lucky-stone goal: **1,511 lucky stones, 18,475 elixirs, and 974 items destroyed**,
  with 26 items reaching +14.
- **Method:** Improve success at intermediate levels so more attempts reach the
  lucky-stone threshold, offset by lower success at the highest attempted levels.
  Adjust destruction gradually to preserve overall item survival and elixir use.
  Pre-run calculated expectations are 1,489 lucky stones, 18,006 elixirs, and
  975.0 destroyed items; these are not measured results.
- **Auto Alchemy settings:** target +14; steady x1 from +6; lucky x1 from +10;
  auto-store on; auto-refill on with 10 items per refill; 0 ms action delay;
  1 ms enhancement time.
- **Character:** Avatar and Premium enabled; Job Suit disabled. Lucky Powder is
  consumed on every enhancement attempt.
- **Rate constraints:** Success from +0 through +4 remains 100%; +5 success is
  93.6% effective (79.6% base). Both base and effective success sequences are
  non-increasing; both destruction sequences are non-decreasing. All rates are
  fixed before starting, without modifying random outcomes.

| From | Base success | Base destruction | Effective success | Effective failure | Effective destruction |
|---:|---:|---:|---:|---:|---:|
| +0 | 100% | 0% | 100% | 0% | 0% |
| +1 | 100% | 0% | 100% | 0% | 0% |
| +2 | 100% | 0% | 100% | 0% | 0% |
| +3 | 100% | 0% | 100% | 0% | 0% |
| +4 | 100% | 0% | 100% | 0% | 0% |
| +5 | 79.6% | 19.4% | 93.6% | 1% | 5.4% |
| +6 | 74.3% | 21.6% | 88.3% | 4.1% | 7.6% |
| +7 | 69% | 23.7% | 83% | 7.3% | 9.7% |
| +8 | 64.4% | 25.9% | 78.4% | 9.7% | 11.9% |
| +9 | 58.1% | 28% | 72.1% | 13.9% | 14% |
| +10 | 44.9% | 35.2% | 62.9% | 19.9% | 17.2% |
| +11 | 34.3% | 39.4% | 52.3% | 26.3% | 21.4% |
| +12 | 21.8% | 44.3% | 39.8% | 33.9% | 26.3% |
| +13 | 8.8% | 49.1% | 26.8% | 42.1% | 31.1% |
| +14 | 8% | 56% | 26% | 36% | 38% |
| +15 | 6% | 63% | 24% | 31% | 45% |
| +16 | 3% | 70% | 21% | 27% | 52% |
| +17 | 1% | 77% | 19% | 22% | 59% |
| +18 | 0% | 84% | 18% | 16% | 66% |
| +19 | 0% | 91% | 18% | 9% | 73% |
| +20 | 0% | 98% | 18% | 2% | 80% |
| +21 | 0% | 99% | 18% | 1% | 81% |

Levels +14 and above were also adjusted to preserve a monotonic, gradual
continuation, but are not attempted with a target of +14.

| Statistic | Result |
|---|---:|
| Total items introduced | 1,000 |
| Items attempted | 1,000 |
| Items destroyed | 974 |
| Items reached +14 | 26 |
| Unfinished items remaining | 0 |
| Enhancement attempts | 18,475 |
| Success outcomes | 16,612 |
| Failure outcomes | 889 |
| Elixirs consumed | 18,475 |
| Lucky Powder consumed | 18,475 |
| Lucky Stones consumed | 1,511 |
| Steady Stones consumed | 1,115 |
| Durability reductions | 1 |
| Displayed elapsed time | 7m 23s |

The run used the normal Auto Alchemy driver and automatic inventory refills.
A temporary update observer stopped it at exactly 1,000 terminal items and
throttled visual refreshes; it did not alter enhancement resolution, materials,
rates, or random outcomes. The ordinary update callback was restored afterward.

The saved rate table matched its pre-run snapshot. Saved statistics matched
the measured results, and no unfinished inventory items remained.
All 1,000 items resolved: 974 destroyed + 26 at target. The five guaranteed-success
levels each recorded 1,889 successes and zero failures or destructions.
The +10 through +13 attempt counts were 734, 460, 228, and 89, respectively,
matching the 1,511 lucky stones consumed.

Compared with Run 3, lucky consumption increased by 417 stones (38.1%), while
elixir consumption increased by 286 (1.6%) and destructions decreased by four.

## Simulation Run 5

- **Goals:** 1,600-2,000 steady stones, 1,400-1,600 lucky stones,
  17,000-19,000 elixirs, and 970-980 destroyed items per 1,000 starting +0 items.
- **Outcome:** All four goals achieved on the first candidate for the steady-stone
  goal: **1,702 steady stones, 1,420 lucky stones, 17,714 elixirs, and 973 destroyed
  items**, with 27 items reaching +14.
- **Targeted change:** Keep Run 4's success and destruction rates exactly.
  Increase the UI's conditional durability-reduction chance to 100% from current
  +6 onward. A steady stack is burned when a failure would reduce durability;
  Auto Alchemy then reapplies steady on the next visit to +6. Thus each attempt
  from exactly +6 consumes one newly applied steady stone, without changing
  enhancement success, destruction, lucky consumption, or elixir consumption probabilities.
  Rates below +6 are unchanged.
- **Calculated expectations:** 1,720 steady stones, 1,489 lucky stones,
  18,006 elixirs, and 975.0 destructions. These are expectations, not measurements.
- **Auto Alchemy settings:** target +14; steady x1 from +6; lucky x1 from +10;
  auto-store on; auto-refill on with 10 items per refill; 0 ms action delay;
  1 ms enhancement time.
- **Character:** Avatar and Premium enabled; Job Suit disabled. Every enhancement
  attempt consumes one elixir and one Lucky Powder.
- **Rate stability:** All rates are fixed before starting. Base and effective
  success remain non-increasing, destruction remains non-decreasing, and success
  from +0 through +4 remains 100%. +5 is 79.6% base / 93.6% effective success.

Durability-reduction percentages below are conditional on failure, before steady
protection. Avatar, Premium, and lucky have no durability-rate modifiers.

| From | Base success | Base destruction | Effective success | Effective failure | Effective destruction | Durability reduction |
|---:|---:|---:|---:|---:|---:|---:|
| +0 | 100% | 0% | 100% | 0% | 0% | 0% |
| +1 | 100% | 0% | 100% | 0% | 0% | 0% |
| +2 | 100% | 0% | 100% | 0% | 0% | 0% |
| +3 | 100% | 0% | 100% | 0% | 0% | 0% |
| +4 | 100% | 0% | 100% | 0% | 0% | 0% |
| +5 | 79.6% | 19.4% | 93.6% | 1% | 5.4% | 10% |
| +6 | 74.3% | 21.6% | 88.3% | 4.1% | 7.6% | 100% |
| +7 | 69% | 23.7% | 83% | 7.3% | 9.7% | 100% |
| +8 | 64.4% | 25.9% | 78.4% | 9.7% | 11.9% | 100% |
| +9 | 58.1% | 28% | 72.1% | 13.9% | 14% | 100% |
| +10 | 44.9% | 35.2% | 62.9% | 19.9% | 17.2% | 100% |
| +11 | 34.3% | 39.4% | 52.3% | 26.3% | 21.4% | 100% |
| +12 | 21.8% | 44.3% | 39.8% | 33.9% | 26.3% | 100% |
| +13 | 8.8% | 49.1% | 26.8% | 42.1% | 31.1% | 100% |
| +14 | 8% | 56% | 26% | 36% | 38% | 100% |
| +15 | 6% | 63% | 24% | 31% | 45% | 100% |
| +16 | 3% | 70% | 21% | 27% | 52% | 100% |
| +17 | 1% | 77% | 19% | 22% | 59% | 100% |
| +18 | 0% | 84% | 18% | 16% | 66% | 100% |
| +19 | 0% | 91% | 18% | 9% | 73% | 100% |
| +20 | 0% | 98% | 18% | 2% | 80% | 100% |
| +21 | 0% | 99% | 18% | 1% | 81% | 100% |

Levels +14 and above are configured but not attempted with a target of +14.

| Statistic | Result |
|---|---:|
| Total items introduced | 1,000 |
| Items attempted | 1,000 |
| Items destroyed | 973 |
| Items reached +14 | 27 |
| Unfinished items remaining | 0 |
| Enhancement attempts | 17,714 |
| Success outcomes | 15,920 |
| Failure outcomes | 821 |
| Elixirs consumed | 17,714 |
| Lucky Powder consumed | 17,714 |
| Lucky Stones consumed | 1,420 |
| Steady Stones consumed | 1,702 |
| Durability reductions not absorbed by steady | 0 |
| Displayed elapsed time | 6m 51s |

The normal Auto Alchemy driver processed exactly 1,000 items with automatic
inventory refills. As in Run 4, a temporary update observer stopped the session
at 1,000 terminal items and throttled visual refreshes, without changing rates,
random outcomes, enhancement resolution, or material consumption.
The ordinary update callback was restored afterward.

All 1,000 items resolved: 973 destroyed + 27 at target. The five guaranteed-success
levels each recorded 1,821 successes with zero failures or destructions.
The 1,702 attempts from current +6 match the 1,702 steady stones consumed.
Lucky usage matches attempts from +10 through +13: 680 + 421 + 223 + 96 = 1,420.

The rate table, buffs, modifiers, and Auto Alchemy settings remained unchanged
throughout the run. The saved rates and statistics were verified against the
completed run, with no unfinished inventory items remaining.
Steady consumption increased by 587 stones compared with Run 4; all other
target metrics stayed inside their existing tolerance bands.

## Simulation Run 6

- **Goals:** 1,874 steady stones, 1,513 lucky stones, 19,245 elixirs, and
  975 destroyed items, each within 5%, per 1,000 starting +0 items.
- **Accepted integer ranges:** 1,781-1,967 steady stones; 1,438-1,588 lucky stones;
  18,283-20,207 elixirs; 927-1,000 destructions (the upper 5% bound exceeds the
  1,000-item batch size). The destruction expectation is still centered on 975.
- **Outcome:** All four goals achieved on the first candidate for these targets:
  **1,800 steady stones, 1,503 lucky stones, 18,663 elixirs, and 972 destructions**.
  Exactly 1,000 items were processed; 28 reached +14.
- **Method:** Gently lower intermediate success and destruction rates to allow
  more retry cycles and visits to +6, while preserving the upper-level flow
  needed for lucky consumption and target survival. A deterministic calculation
  selected the candidate; no random simulations were used for selection.
- **Calculated expectations:** 1,864.8 steady stones, 1,502.9 lucky stones,
  19,257.3 elixirs, and 975.04 destructions. These are not measured results.
- **Auto Alchemy settings:** target +14; steady x1 from +6; lucky x1 from +10;
  auto-store on; auto-refill on with 10 items per refill; 0 ms action delay;
  1 ms enhancement time.
- **Character:** Avatar and Premium enabled; Job Suit disabled. Every enhancement
  attempt consumes one elixir and one Lucky Powder.
- **Rate constraints:** Success from +0 through +4 remains 100%; +5 success is
  79.8% base / 93.8% effective. Both base and effective success are non-increasing;
  both destruction schedules are non-decreasing. Durability rates retain Run 5's
  settings. All rates are fixed before starting and remain unchanged during the run.

Durability reduction is conditional on failure, before steady protection.
Rates are indexed by the item's current enhancement level.

| From | Base success | Base destruction | Effective success | Effective failure | Effective destruction | Durability reduction |
|---:|---:|---:|---:|---:|---:|---:|
| +0 | 100% | 0% | 100% | 0% | 0% | 0% |
| +1 | 100% | 0% | 100% | 0% | 0% | 0% |
| +2 | 100% | 0% | 100% | 0% | 0% | 0% |
| +3 | 100% | 0% | 100% | 0% | 0% | 0% |
| +4 | 100% | 0% | 100% | 0% | 0% | 0% |
| +5 | 79.8% | 19.2% | 93.8% | 1% | 5.2% | 10% |
| +6 | 72.9% | 21.3% | 86.9% | 5.8% | 7.3% | 100% |
| +7 | 67.6% | 23.3% | 81.6% | 9.1% | 9.3% | 100% |
| +8 | 63% | 25.4% | 77% | 11.6% | 11.4% | 100% |
| +9 | 56.7% | 27.4% | 70.7% | 15.9% | 13.4% | 100% |
| +10 | 44.9% | 34.4% | 62.9% | 20.7% | 16.4% | 100% |
| +11 | 34.2% | 38.4% | 52.2% | 27.4% | 20.4% | 100% |
| +12 | 21.7% | 43.1% | 39.7% | 35.2% | 25.1% | 100% |
| +13 | 8.6% | 47.7% | 26.6% | 43.7% | 29.7% | 100% |
| +14 | 8% | 56% | 26% | 36% | 38% | 100% |
| +15 | 6% | 63% | 24% | 31% | 45% | 100% |
| +16 | 3% | 70% | 21% | 27% | 52% | 100% |
| +17 | 1% | 77% | 19% | 22% | 59% | 100% |
| +18 | 0% | 84% | 18% | 16% | 66% | 100% |
| +19 | 0% | 91% | 18% | 9% | 73% | 100% |
| +20 | 0% | 98% | 18% | 2% | 80% | 100% |
| +21 | 0% | 99% | 18% | 1% | 81% | 100% |

Levels +14 and above retain Run 5's rates and are not attempted with a +14 target.

| Target metric | Target | Measured | Signed error | Within 5% |
|---|---:|---:|---:|---|
| Steady Stones consumed | 1,874 | 1,800 | -3.95% | Yes |
| Lucky Stones consumed | 1,513 | 1,503 | -0.66% | Yes |
| Elixirs consumed | 19,245 | 18,663 | -3.02% | Yes |
| Items destroyed | 975 | 972 | -0.31% | Yes |

| Statistic | Result |
|---|---:|
| Total items introduced | 1,000 |
| Items attempted | 1,000 |
| Items destroyed | 972 |
| Items reached +14 | 28 |
| Unfinished items remaining | 0 |
| Enhancement attempts | 18,663 |
| Success outcomes | 16,761 |
| Failure outcomes | 930 |
| Elixirs consumed | 18,663 |
| Lucky Powder consumed | 18,663 |
| Lucky Stones consumed | 1,503 |
| Steady Stones consumed | 1,800 |
| Durability reductions not absorbed by steady | 3 |
| Displayed elapsed time | 7m 17s |

The normal Auto Alchemy driver processed exactly 1,000 terminal items with
automatic inventory refills. A temporary update observer stopped the session
at that count and throttled visual refreshes, without changing enhancement
resolution, random outcomes, materials, or rates. Its ordinary callback was
restored afterward.

All 1,000 items resolved: 972 destroyed + 28 at target. The five guaranteed-success
levels each recorded 1,930 successes and no failures or destructions.
The 1,800 attempts from exactly +6 match steady consumption. Lucky usage matches
attempts from +10 through +13: 712 + 450 + 241 + 100 = 1,503.
The three unabsorbed durability reductions occurred at +5, below the steady
application threshold.

Rates, buffs, modifiers, and Auto Alchemy settings remained unchanged throughout.
Saved rates and statistics matched the completed run, with no unfinished inventory
items remaining. No further iteration was needed because every measured target
was within its requested 5% margin.

## Simulation Run 7 - 10,000-item validation

- **Purpose:** Test Run 6's configuration on 10,000 fresh +0 items without further
  tuning. This is a new batch, not a continuation of Run 6's statistics.
- **Outcome:** Completed all 10,000 items with Run 6's rates unchanged:
  **18,854 steady stones, 15,120 lucky stones, 194,531 elixirs, and 9,774
  destructions**, with 226 items reaching +14. All four metrics are within
  1.1% of the scaled reference targets, comfortably inside the 5% margins.
- **Scaled reference targets:** 18,740 steady stones, 15,130 lucky stones,
  192,450 elixirs, and 9,750 destructions, retaining the previous 5% margins.
- **Calculated expectations:** 18,648.3 steady stones, 15,028.8 lucky stones,
  192,573.3 elixirs, 9,750.4 destructions, and 249.6 items reaching +14.
  These are analytical expectations, not measured results.
- **Auto Alchemy settings:** target +14; steady x1 from +6; lucky x1 from +10;
  auto-store on; auto-refill on with 10 items per refill; 0 ms action delay;
  1 ms enhancement time.
- **Character:** Avatar and Premium enabled; Job Suit disabled. Every enhancement
  attempt consumes one elixir and one Lucky Powder.
- **Rates:** Exactly Run 6's table, fixed throughout. Durability reduction remains
  100% on failure from +6 onward, before steady protection.

| From | Base success | Base destruction | Effective success | Effective failure | Effective destruction | Durability reduction |
|---:|---:|---:|---:|---:|---:|---:|
| +0 | 100% | 0% | 100% | 0% | 0% | 0% |
| +1 | 100% | 0% | 100% | 0% | 0% | 0% |
| +2 | 100% | 0% | 100% | 0% | 0% | 0% |
| +3 | 100% | 0% | 100% | 0% | 0% | 0% |
| +4 | 100% | 0% | 100% | 0% | 0% | 0% |
| +5 | 79.8% | 19.2% | 93.8% | 1% | 5.2% | 10% |
| +6 | 72.9% | 21.3% | 86.9% | 5.8% | 7.3% | 100% |
| +7 | 67.6% | 23.3% | 81.6% | 9.1% | 9.3% | 100% |
| +8 | 63% | 25.4% | 77% | 11.6% | 11.4% | 100% |
| +9 | 56.7% | 27.4% | 70.7% | 15.9% | 13.4% | 100% |
| +10 | 44.9% | 34.4% | 62.9% | 20.7% | 16.4% | 100% |
| +11 | 34.2% | 38.4% | 52.2% | 27.4% | 20.4% | 100% |
| +12 | 21.7% | 43.1% | 39.7% | 35.2% | 25.1% | 100% |
| +13 | 8.6% | 47.7% | 26.6% | 43.7% | 29.7% | 100% |
| +14 | 8% | 56% | 26% | 36% | 38% | 100% |
| +15 | 6% | 63% | 24% | 31% | 45% | 100% |
| +16 | 3% | 70% | 21% | 27% | 52% | 100% |
| +17 | 1% | 77% | 19% | 22% | 59% | 100% |
| +18 | 0% | 84% | 18% | 16% | 66% | 100% |
| +19 | 0% | 91% | 18% | 9% | 73% | 100% |
| +20 | 0% | 98% | 18% | 2% | 80% | 100% |
| +21 | 0% | 99% | 18% | 1% | 81% | 100% |

Rows are indexed by current enhancement level. Levels +14 and above are configured
but not attempted with a +14 target.

| Statistic | Result |
|---|---:|
| Total items introduced | 10,000 |
| Items attempted | 10,000 |
| Items destroyed | 9,774 |
| Items reached +14 | 226 |
| Unfinished items remaining | 0 |
| Enhancement attempts | 194,531 |
| Success outcomes | 174,662 |
| Failure outcomes | 10,095 |
| Elixirs consumed | 194,531 |
| Lucky Powder consumed | 194,531 |
| Lucky Stones consumed | 15,120 |
| Steady Stones consumed | 18,854 |
| Durability reductions not absorbed by steady | 22 |
| Displayed elapsed time | 77m 4s |
| Destruction rate across starting items | 97.74% |
| Target attainment rate across starting items | 2.26% |
| Elixirs per starting item | 19.4531 |
| Lucky stones per starting item | 1.5120 |
| Steady stones per starting item | 1.8854 |

### Comparison with the reference targets and Run 6

| Metric | Scaled target | Measured total | Signed target error | Run 7 per 1,000 items | Run 6 per 1,000 items |
|---|---:|---:|---:|---:|---:|
| Steady Stones consumed | 18,740 | 18,854 | +0.61% | 1,885.4 | 1,800 |
| Lucky Stones consumed | 15,130 | 15,120 | -0.07% | 1,512.0 | 1,503 |
| Elixirs consumed | 192,450 | 194,531 | +1.08% | 19,453.1 | 18,663 |
| Items destroyed | 9,750 | 9,774 | +0.25% | 977.4 | 972 |
| Items reached +14 | - | 226 | - | 22.6 | 28 |

Normalized elixir and steady consumption were 4.23% and 4.74% higher than Run 6,
respectively, while lucky consumption was 0.60% higher. This larger batch stayed
close to the analytical expectations and the requested reference targets without
any retuning.

### Cumulative checkpoints

These are observations within this single run, not separately tuned simulations.

| Items resolved | Items destroyed | Items at +14 | Elixirs consumed | Lucky Stones consumed | Steady Stones consumed |
|---|---:|---:|---:|---:|---:|
| 1,000 | 972 | 28 | 19,108 | 1,512 | 1,857 |
| 2,000 | 1,952 | 48 | 38,711 | 3,016 | 3,763 |
| 3,000 | 2,929 | 71 | 58,446 | 4,540 | 5,677 |
| 4,000 | 3,913 | 87 | 77,943 | 6,033 | 7,558 |
| 5,000 | 4,890 | 110 | 97,059 | 7,576 | 9,407 |
| 6,000 | 5,870 | 130 | 116,868 | 9,115 | 11,325 |
| 7,000 | 6,844 | 156 | 136,313 | 10,600 | 13,204 |
| 8,000 | 7,816 | 184 | 155,907 | 12,161 | 15,099 |
| 9,000 | 8,789 | 211 | 175,252 | 13,730 | 16,961 |
| 10,000 | 9,774 | 226 | 194,531 | 15,120 | 18,854 |

### Verification

The normal Auto Alchemy driver performed every attempt, with automatic refills
of 10 fresh items. A temporary update observer recorded the checkpoints, limited
visual refreshes, and stopped at exactly 10,000 terminal items. It did not alter
rates, random outcomes, enhancement resolution, materials, or simulation timing.
The ordinary update callback was restored afterward.

All 10,000 items resolved: 9,774 destroyed + 226 at target.
The five guaranteed-success levels each recorded 20,095 successes and no
failures or destructions. Attempts from exactly +6 totaled 18,854, matching steady
consumption. Attempts from +10 through +13 were 7,300, 4,528, 2,355, and 937,
whose sum matches the 15,120 lucky stones consumed.
All 22 unabsorbed durability reductions occurred at +5, below the steady threshold.

The full rate table matched its pre-run snapshot. Buffs, modifiers, Auto Alchemy
settings, and enhancement time also remained unchanged. Saved rates and statistics
matched the completed run, and no unfinished inventory items remained.

## Simulation Run 8 - fresh 1,000-item test

One batch, without retuning or retries, using the [Run 6 rate table](#simulation-run-6).
Auto Alchemy used its built-in 1,000-item limit, target +14, steady x1 from +6,
lucky x1 from +10, Avatar and Premium on, Job Suit off, and Lucky Powder on every
attempt. Durability reduction on reset was 100% from +6, as in Run 6.

| Metric | Target | Measured | Difference |
|---|---:|---:|---:|
| Steady stones consumed | 1,874 | 1,861 | -0.69% |
| Lucky stones consumed | 1,513 | 1,485 | -1.85% |
| Elixirs consumed | 19,245 | 19,158 | -0.45% |
| Items destroyed | 975 | 974 | -0.10% |

All four results were within 5%. Of the 1,000 items attempted, 974 were
destroyed and 26 reached +14; none were unfinished. The 19,158 attempts used
19,158 Lucky Powders. The saved counters matched the final state, and the
rate table and configuration matched the pre-run snapshot.
