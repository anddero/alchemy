/* Chance calculation, stone application and single enhancement attempts. */

const RATE_LABELS = { success: 'Success', destroy: 'Vanish', fail: 'Reset', degrade: 'Durability reduced' };

function rateNumber(value) {
  return typeof value === 'number' || (typeof value === 'string' && value.trim() !== '')
    ? Number(value) : NaN;
}

// Sum the entered decimals before converting back to a number, so equal totals compare
// equally (and a tiny positive reset chance is not rounded away by subtracting near 100).
function sumRates(...values) {
  if (!values.every(Number.isFinite)) return NaN;
  if (values.every(Number.isSafeInteger)) return values.reduce((a, b) => a + b, 0);
  const terms = values.map(value => {
    const [digits, exponent = 0] = String(value).split('e');
    const [whole, fraction = ''] = digits.split('.');
    return { units: BigInt(whole + fraction), power: Number(exponent) - fraction.length };
  });
  const power = Math.min(...terms.map(term => term.power));
  const units = terms.reduce((sum, term) => sum + term.units * 10n ** BigInt(term.power - power), 0n);
  return Number(`${units}e${power}`);
}

function baseChances(row) {
  const success = rateNumber(row.success);
  const destroy = rateNumber(row.destroy);
  return { success, destroy, fail: sumRates(100, -success, -destroy), degrade: rateNumber(row.degrade) };
}

function rateErrors(chances, previous) {
  const errors = {};
  const inRange = value => Number.isFinite(value) && value >= 0 && value <= 100;
  for (const key of ['success', 'destroy', 'degrade']) {
    const value = chances[key];
    if (!inRange(value)) {
      errors[key] = `${RATE_LABELS[key]} must be a number from 0 to 100.`;
    } else if (previous && inRange(previous[key]) &&
        (key === 'success' ? value > previous[key] : value < previous[key])) {
      errors[key] = `${RATE_LABELS[key]} cannot be ${key === 'success' ? 'higher' : 'lower'} than at the previous level.`;
    }
  }
  if (inRange(chances.success) && inRange(chances.destroy)) {
    if (chances.fail < 0 || (chances.fail === 0 && chances.success !== 100)) {
      const message = chances.fail < 0 ? 'Success plus Vanish cannot exceed 100%.'
        : 'Reset must be positive unless Success is exactly 100%.';
      errors.fail = message;
      errors.success ||= message;
      errors.destroy ||= message;
    } else if (previous && inRange(previous.fail) && inRange(previous.destroy) &&
        sumRates(chances.fail, chances.destroy) < sumRates(previous.fail, previous.destroy)) {
      errors.fail = 'Reset plus Vanish cannot be lower than at the previous level.';
    }
  } else if (!inRange(chances.fail)) {
    errors.fail = 'A valid Reset requires Success and Vanish to be numbers from 0 to 100.';
  }
  return errors;
}

function rateWarnings(level, chances) {
  const warnings = {};
  if (level < 5 && Number.isFinite(chances.destroy) && chances.destroy > 0 && chances.destroy <= 100) {
    warnings.destroy = 'Warning: Vanish should be 0% for attempts from +0 through +4 (table rows +1 through +5). This does not block enhancement.';
  }
  return warnings;
}

function rateConfigurationError() {
  let previous;
  for (const [i, row] of State.config.rates.entries()) {
    const chances = baseChances(row);
    if (Object.keys(rateErrors(chances, previous)).length) {
      return `Invalid base rates at +${i + 1}. Fix the highlighted fields in Enhancement Rates.`;
    }
    previous = chances;
  }
  for (const key of MODIFIER_KEYS) {
    for (const field of ['success', 'destroy', 'degrade']) {
      const delta = rateNumber(State.config.modifiers[key][field]);
      if (!Number.isFinite(delta) || delta < -100 || delta > 100) {
        return `${MODIFIER_LABELS[key]}: the ${RATE_LABELS[field]} modifier must be a number from -100 to 100.`;
      }
    }
  }
  return calculatedRatesError();
}

/**
 * Chances for pushing an item from `level` to `level + 1`.
 * `ctx.lucky` enables a single bonus when the item has any lucky stacks, `ctx.steady` whether it carries
 * the steady attribute, plus the character buffs avatar / premium / jobsuit.
 * A Lucky Powder is always part of an attempt, so the base rates already include it.
 */
function computeRates(level, ctx) {
  const chances = baseChances(State.config.rates[level]);
  const active = {
    lucky: Number(ctx.lucky) > 0,
    avatar: !!ctx.avatar,
    premium: !!ctx.premium,
    jobsuit: !!ctx.jobsuit
  };

  for (const key of MODIFIER_KEYS) {
    if (!active[key]) continue;
    const mod = State.config.modifiers[key];
    for (const field of ['success', 'destroy', 'degrade']) {
      const delta = rateNumber(mod[field]);
      chances[field] = sumRates(chances[field], delta);
    }
  }

  const capped = {};
  if (Number.isFinite(chances.success) && chances.success > 100) {
    capped.success = chances.success;
    chances.success = 100;
  }
  if (Number.isFinite(chances.destroy) && chances.destroy < 0) {
    capped.destroy = chances.destroy;
    chances.destroy = 0;
  }
  chances.fail = sumRates(100, -chances.success, -chances.destroy);
  if (ctx.steady) chances.degrade = 0;
  return { chances, capped };
}

function computeChances(level, ctx) {
  return computeRates(level, ctx).chances;
}

function calculatedRatesError() {
  // Validate every supported combination, independent of table filters and active buffs.
  for (const lucky of [false, true]) {
    for (let buffs = 0; buffs < 8; buffs++) {
      const ctx = { lucky, avatar: !!(buffs & 1), premium: !!(buffs & 2), jobsuit: !!(buffs & 4) };
      for (let level = 0; level < State.config.rates.length; level++) {
        const error = modifiedRatesError(level, computeChances(level, ctx));
        if (!error) continue;
        const label = [`Lucky ${lucky ? 'on' : 'off'}`, ...BUFFS.filter(buff => ctx[buff.key]).map(buff => buff.label)].join(', ');
        return `${error} Combination: ${label}. Fix the highlighted fields in Enhancement Rates; all calculated combinations must be valid.`;
      }
    }
  }
  return '';
}

function modifiedRatesError(level, chances) {
  const message = Object.values(rateErrors(chances))[0];
  return message ? `Invalid modified rates at +${level + 1}: ${message} Check the modifiers.` : '';
}

function attemptRates(item, character) {
  const error = rateConfigurationError();
  if (error || !item || item.level >= MAX_LEVEL) return { error };
  // Steady absorbs durability loss after the roll, so the raw chance must still be valid.
  const chances = computeChances(item.level, { ...itemContext(item, character), steady: 0 });
  return { chances, error: modifiedRatesError(item.level, chances) };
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
 * Returns an outcome, { error } for invalid chances, or null if the attempt is unavailable.
 */
function performAttempt(container, item, character, validatedChances) {
  if (item.level >= MAX_LEVEL) return null;
  const level = item.level;
  const luckyStacks = item.lucky || 0;
  const { chances, error } = validatedChances ? { chances: validatedChances } : attemptRates(item, character);
  if (error) return { error };
  if (missingAttemptMaterials(container).length) return null;
  removeItems(container, makeSpec('elixir'), 1);
  removeItems(container, makeSpec('powder'), 1);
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
    attempts: 0, successes: 0, failures: 0, destructions: 0, degradations: 0, absorbed: 0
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
    } else if (result.absorbed) {
      bucket.absorbed++;
    }
  }
}
