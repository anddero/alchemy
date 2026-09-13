/* Chance calculation, stone application and single enhancement attempts. */

/**
 * Chances for pushing an item from `level` to `level + 1`.
 * `ctx.lucky` is the number of lucky stacks on the item, `ctx.steady` whether it carries
 * the steady attribute, plus the character buffs avatar / premium / jobsuit.
 * A Lucky Powder is always part of an attempt, so the base rates already include it.
 */
function computeChances(level, ctx) {
  const row = State.config.rates[level];
  if (!row) return { success: 0, fail: 0, destroy: 0, degrade: 0 };

  const mods = State.config.modifiers;
  let success = Number(row.success) || 0;
  let destroy = Number(row.destroy) || 0;
  let degrade = Number(row.degrade) || 0;

  const stacks = clamp(Number(ctx.lucky) || 0, 0, MAX_LUCKY);
  const weights = {
    lucky: stacks,
    avatar: ctx.avatar ? 1 : 0,
    premium: ctx.premium ? 1 : 0,
    jobsuit: ctx.jobsuit ? 1 : 0
  };

  for (const key of MODIFIER_KEYS) {
    const weight = weights[key];
    if (!weight) continue;
    const mod = mods[key] || {};
    success += (Number(mod.success) || 0) * weight;
    destroy += (Number(mod.destroy) || 0) * weight;
    degrade += (Number(mod.degrade) || 0) * weight;
  }

  destroy = clamp(destroy, 0, 100);
  success = clamp(success, 0, 100);
  destroy = Math.min(destroy, 100 - success);
  // Failure stays possible unless the success chance is explicitly 99% or more.
  if (success < MIN_FAILURE_EXEMPT_SUCCESS) {
    destroy = Math.min(destroy, Math.max(0, 100 - MIN_FAILURE - success));
  }
  degrade = ctx.steady ? 0 : clamp(degrade, 0, 100);

  return { success, fail: 100 - success - destroy, destroy, degrade };
}

/** Chance context for an item plus the currently active character buffs. */
function itemContext(item, character) {
  return {
    lucky: item ? item.lucky || 0 : 0,
    steady: item ? Number(item.steady) || 0 : 0,
    avatar: !!character.avatar,
    premium: !!character.premium,
    jobsuit: !!character.jobsuit
  };
}

function canApplyStone(item, type) {
  if (!item) return false;
  return type === 'lucky'
    ? (item.lucky || 0) < MAX_LUCKY
    : (Number(item.steady) || 0) < MAX_STEADY;
}

/** Consumes one stone from `container` and puts its attribute on the item. */
function applyStone(container, item, type) {
  if (!canApplyStone(item, type)) return false;
  if (countType(container, type) < 1) return false;
  removeItems(container, makeSpec(type), 1);
  if (type === 'lucky') item.lucky = (item.lucky || 0) + 1;
  else item.steady = (Number(item.steady) || 0) + 1;
  return true;
}

function missingAttemptMaterials(container) {
  return ['elixir', 'powder'].filter(type => countType(container, type) < 1);
}

function rollOutcome(chances) {
  const roll = Math.random() * 100;
  if (roll < chances.success) return 'success';
  if (roll < chances.success + chances.destroy) return 'destroy';
  return 'fail';
}

/**
 * Consumes an elixir plus a lucky powder and resolves one attempt on `item`.
 * One lucky stack is spent per attempt; one steady stack is burned whenever a failure
 * would have reduced the durability.
 * Returns { outcome, degraded, absorbed, chances, consumed, level, luckyStacks } or null.
 */
function performAttempt(container, item, character) {
  if (item.level >= MAX_LEVEL) return null;
  if (missingAttemptMaterials(container).length) return null;

  removeItems(container, makeSpec('elixir'), 1);
  removeItems(container, makeSpec('powder'), 1);

  const level = item.level;
  const luckyStacks = item.lucky || 0;
  // The raw durability-reduced chance is rolled first; steady stacks absorb the result.
  const chances = computeChances(level, Object.assign(itemContext(item, character), { steady: 0 }));
  const outcome = rollOutcome(chances);
  let degraded = false;
  let absorbed = false;

  if (outcome === 'success') {
    item.level = level + 1;
  } else if (outcome === 'fail') {
    item.level = 0;
    if (Math.random() * 100 < chances.degrade) {
      if (Number(item.steady) > 0) {
        item.steady -= 1;
        absorbed = true;
      } else {
        item.degraded = true;
        degraded = true;
      }
    }
  }
  if (luckyStacks > 0) item.lucky = luckyStacks - 1;

  return {
    outcome,
    degraded,
    absorbed,
    chances,
    consumed: { elixir: 1, powder: 1 },
    level,
    luckyStacks
  };
}

function recordStoneUse(stats, type) {
  if (type === 'lucky') stats.luckyUsed++;
  else stats.steadyUsed++;
}

function recordAttempt(stats, level, result) {
  stats.attempts++;
  stats.elixirsUsed += result.consumed.elixir;
  stats.powdersUsed += result.consumed.powder;

  const bucket = stats.levels[level] || (stats.levels[level] = {
    attempts: 0, successes: 0, failures: 0, destructions: 0, degradations: 0
  });
  bucket.attempts++;

  if (result.outcome === 'success') {
    stats.successes++;
    bucket.successes++;
    stats.bestLevel = Math.max(stats.bestLevel, level + 1);
  } else if (result.outcome === 'destroy') {
    stats.destructions++;
    bucket.destructions++;
  } else {
    stats.failures++;
    bucket.failures++;
    if (result.degraded) {
      stats.degradations++;
      bucket.degradations++;
    }
  }
}
