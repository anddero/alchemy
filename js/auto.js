/* Automatic alchemy: a bot that drives the same alchemy window a player uses. */

const Auto = {
  running: false,
  timer: null,
  stopReason: '',
  /** Hooks assigned by the UI layer. */
  onUpdate: null,
  onLog: null,
  onProgress: null
};

const RESERVED_MATERIAL_SLOTS = MATERIAL_TYPES.length;
const FAST_REPORT_ATTEMPTS = 1000;
const FAST_SLICE_MS = 16;

function autoLog(message, kind) {
  // Destruction is a routine 'bad' outcome; only surface errors that block the run.
  if (State.config.fastAuto && (Auto.running || kind !== 'bad')) return;
  if (Auto.onLog) Auto.onLog(message, kind || 'info');
}

function autoUpdate() {
  if (Auto.onUpdate) Auto.onUpdate();
}

function setFastAuto(enabled) {
  State.config.fastAuto = enabled;
  if (Auto.running) {
    // Nothing is consumed until resolution; resume from the staged window.
    clearTimeout(Auto.timer);
    Auto.timer = setTimeout(autoTick, 0);
  }
}

function clearAlchemyWindow() {
  State.alchemy = { itemIndex: null, consumable: null, powder: false };
}

function topUpMaterials(types) {
  for (const type of types) {
    if (countType(State.inventory, type) > 0) continue;
    const added = addItems(State.inventory, makeSpec(type), State.auto.refillAmount);
    if (added > 0) autoLog(`Refilled ${formatNumber(added)} x ${ITEM_TYPES[type].label}.`, 'info');
  }
}

/** Moves a single inventory slot into the storage; false when the storage is full. */
function storeSlot(index) {
  const slot = State.inventory.slots[index];
  if (!slot) return true;
  if (addItems(State.storage, specOf(slot), slot.qty) < slot.qty) {
    stopAuto('Storage is full.', 'bad');
    return false;
  }
  autoLog(`Stored item +${slot.level}${slot.degraded ? ' (durability reduced)' : ''}.`, 'good');
  State.inventory.slots[index] = null;
  if (State.alchemy.itemIndex === index) clearAlchemyWindow();
  return true;
}

/** Moves every piece of gear from the inventory into the storage. */
function storeAllGear() {
  let stored = 0;
  State.inventory.slots.forEach((slot, i) => {
    if (!slot || slot.type !== 'item') return;
    const moved = addItems(State.storage, specOf(slot), slot.qty);
    if (moved >= slot.qty) State.inventory.slots[i] = null;
    else slot.qty -= moved;
    stored += moved;
  });
  return stored;
}

/** Adds a batch of fresh +0 items, as far as the free slots allow. */
function refillInventoryWithItems() {
  const reserve = State.auto.refill ? RESERVED_MATERIAL_SLOTS : 0;
  const usedByMaterials = State.inventory.slots.filter(s => s && s.type !== 'item').length;
  const room = Math.max(0, freeSlots(State.inventory) - Math.max(0, reserve - usedByMaterials));
  const wanted = Math.min(room, Math.max(1, State.auto.refillItems));
  if (wanted <= 0) return 0;
  return addItems(State.inventory, makeSpec('item', 0, false, 0, 0), wanted);
}

function cancelAuto() {
  Auto.running = false;
  if (Auto.timer) clearTimeout(Auto.timer);
  Auto.timer = null;
  Auto.stopReason = '';
}

function stopAuto(reason, kind) {
  if (!Auto.running && !reason) return;
  cancelAuto();
  Auto.stopReason = reason || 'Stopped.';
  State.alchemy.consumable = null;  State.alchemy.powder = false;

  autoLog(`Session ended: ${Auto.stopReason}`, kind || 'warn');
  saveState();
  autoUpdate();
}

function autoItemLimitReason() {
  const limit = State.auto.itemLimit;
  if (!Number.isSafeInteger(limit) || limit < 0) {
    return 'Invalid item limit. Enter a nonnegative whole number (0 means unlimited).';
  }
  const completed = State.stats.itemsDestroyed + State.stats.itemsReachedTarget;
  return limit > 0 && completed >= limit
    ? `Item limit reached: ${formatNumber(completed)} / ${formatNumber(limit)} items vanished or reached the target.`
    : '';
}

function stopAtAutoItemLimit() {
  const reason = autoItemLimitReason();
  if (!reason) return false;
  stopAuto(reason, 'warn');
  return true;
}

function describeAutoStoneTiming(stone) {
  const { target } = State.auto;
  const minItemLevel = Number(State.auto[`${stone}From`]);
  const stacks = Number(State.auto[`${stone}Stacks`]);
  const name = ITEM_TYPES[stone].label;
  if (stacks === 0) return `${name} off (0 stacks).`;
  if (minItemLevel >= target) {
    return `${name} not applied: minimum item level +${minItemLevel} is at or above the target +${target}.`;
  }
  return `${name}: maintain ${stacks} ${stacks === 1 ? 'stack' : 'stacks'} on items at +${minItemLevel} or higher. ` +
    `Start while the item is at +${minItemLevel}, before attempting +${minItemLevel + 1}.`;
}

function startAuto() {
  if (Auto.running) return;
  const error = rateConfigurationError();
  if (error) {
    autoLog(error, 'bad');
    autoUpdate();
    return;
  }
  const cfg = State.auto;
  if (cfg.target < 1 || cfg.target > MAX_LEVEL) {
    autoLog('Invalid target level.', 'bad');
    return;
  }
  if (stopAtAutoItemLimit()) return;

  clearAlchemyWindow();
  statsResume(State.stats);
  Auto.stopReason = '';  Auto.running = true;
  autoLog(`Session started. Target +${cfg.target}. ${STONE_TYPES.map(describeAutoStoneTiming).join(' ')}` +
    `${cfg.refill ? ' Auto-refill ON.' : ''}` +
    `${cfg.itemLimit ? ` Item limit ${formatNumber(cfg.itemLimit)} (existing statistics included).` : ''}`, 'good');
  autoUpdate();
  autoTick();
}

/** Selects the next item in the inventory; returns false when the session cannot continue. */
function pickNextItem() {
  const target = State.auto.target;
  let index = findGearIndex(State.inventory, s => s.level < target);

  if (index === -1) {
    // Every item in the inventory has either vanished or been stored.
    if (!State.auto.refill) {
      stopAuto('No more items to enhance.', 'warn');
      return false;
    }

    topUpMaterials(MATERIAL_TYPES);
    const added = refillInventoryWithItems();
    if (added <= 0) {
      stopAuto('Could not refill the inventory (no free slots).', 'bad');
      return false;
    }
    autoLog(`Inventory refilled with ${formatNumber(added)} fresh +0 item(s).`, 'info');
    State.stats.totalItems += added;    index = findGearIndex(State.inventory, s => s.level < target);
    if (index === -1) {
      stopAuto('No usable items after refill.', 'bad');
      return false;
    }
  }

  clearAlchemyWindow();
  State.alchemy.itemIndex = index;
  State.stats.itemsAttempted++;
  return true;
}

/** Top up missing stacks before rolling currentItemLevel -> currentItemLevel + 1. */
function nextWantedStone(item) {
  const cfg = State.auto;
  const currentItemLevel = item.level;
  if (currentItemLevel >= cfg.steadyFrom && (Number(item.steady) || 0) < Math.min(cfg.steadyStacks, MAX_STEADY)) {
    return 'steady';
  }
  if (currentItemLevel >= cfg.luckyFrom && (item.lucky || 0) < Math.min(cfg.luckyStacks, MAX_LUCKY)) {
    return 'lucky';
  }
  return null;
}

/** Waits the player-like pause before the next action. */
function scheduleNextAction() {
  autoUpdate();
  Auto.timer = setTimeout(autoTick, Math.max(0, State.auto.actionDelayMs));
}

function ensureMaterial(type) {
  if (State.auto.refill) topUpMaterials([type]);
  if (countType(State.inventory, type) < 1) {
    stopAuto(`Out of materials: ${ITEM_TYPES[type].label}.`, 'bad');
    return false;
  }
  return true;
}

/** Advances one setup step, or returns the consumable ready to resolve. */
function prepareAutoAction() {
  const target = State.auto.target;
  const item = selectedItem();

  if (item && item.level >= target) {
    State.alchemy.itemIndex = null;
    return;
  }

  if (!item) {
    const next = findGearIndex(State.inventory, s => s.level < target);
    if (next === -1) {
      const finished = findGearIndex(State.inventory, s => s.level >= target);
      if (finished !== -1) {
        if (!State.auto.autoStore) {
          stopAuto('Nothing left to enhance.', 'warn');
          return;
        }
        storeSlot(finished);
        return;
      }
    }
    pickNextItem();
    return;
  }

  const stone = nextWantedStone(item);
  const wanted = stone || 'elixir';

  if (State.alchemy.consumable !== wanted) {
    if (!ensureMaterial(wanted)) return;
    State.alchemy.consumable = wanted;
    State.alchemy.powder = false;
    return;
  }

  if (!stone && !State.alchemy.powder) {
    if (!ensureMaterial('powder')) return;
    State.alchemy.powder = true;
    return;
  }

  return wanted;
}

function autoTick() {
  if (!Auto.running || stopAtAutoItemLimit()) return;
  const error = rateConfigurationError();
  if (error) {
    stopAuto(error, 'bad');
    return;
  }
  if (State.config.fastAuto) {
    runFastBatch();
    return;
  }

  const action = prepareAutoAction();
  if (!Auto.running) return;
  if (!action) {
    scheduleNextAction();
    return;
  }
  autoUpdate();
  const duration = Math.max(1, State.config.speedMs);
  if (Auto.onProgress) Auto.onProgress(duration);
  Auto.timer = setTimeout(() => {
    autoResolve(action);
    if (Auto.running) scheduleNextAction();
  }, duration);
}

function runFastBatch() {
  const reportAt = State.stats.attempts + FAST_REPORT_ATTEMPTS - State.stats.attempts % FAST_REPORT_ATTEMPTS;
  const deadline = performance.now() + FAST_SLICE_MS;
  // autoTick validated all combinations. No UI edits can interleave until we yield.
  const rates = [0, 1].map(lucky => {
    const ctx = itemContext({ lucky }, State.character);
    return State.config.rates.map((_, level) => computeChances(level, ctx));
  });
  do {
    const action = prepareAutoAction();
    if (action) autoResolve(action, rates);
  } while (Auto.running && State.stats.attempts < reportAt && performance.now() < deadline);
  if (!Auto.running) return;
  if (State.stats.attempts === reportAt) {
    saveState();
    autoUpdate();
  }
  Auto.timer = setTimeout(autoTick, 0);
}

function autoResolve(action, batchRates) {
  if (!Auto.running || stopAtAutoItemLimit()) return;

  const item = selectedItem();
  if (!item) return;

  const stone = action === 'elixir' ? null : action;
  if (stone) {
    const error = !batchRates && rateConfigurationError();
    if (error) {
      stopAuto(error, 'bad');
      return;
    }
    if (applyStone(State.inventory, item, stone)) {
      recordStoneUse(State.stats, stone);
      autoLog(`${ITEM_TYPES[stone].label} applied to item at +${item.level}, before attempting +${item.level + 1} ` +
        `(lucky ${item.lucky || 0}, steady ${Number(item.steady) || 0}).`, 'info');
    }
  } else {
    const chances = batchRates?.[Number(item.lucky > 0)][item.level];
    const result = performAttempt(State.inventory, item, State.character, chances);
    if (!result || result.error) {
      stopAuto(result?.error || 'Attempt could not be performed.', 'bad');
      return;
    }

    recordAttempt(State.stats, result.level, result);
    const from = `+${result.level}`;

    if (result.outcome === 'success') {
      if (item.level >= State.auto.target) {
        State.stats.itemsReachedTarget++;
        autoLog(`${from} -> +${item.level} SUCCESS - target reached.`, 'good');
      } else {
        autoLog(`${from} -> +${item.level} success.`, 'good');
      }
    } else if (result.outcome === 'destroy') {
      State.stats.itemsDestroyed++;
      autoLog(`${from} DESTROYED - item vanished.`, 'bad');
      State.inventory.slots[State.alchemy.itemIndex] = null;
      State.alchemy.itemIndex = null;
    } else {
      autoLog(`${from} failed -> +0` +
        (result.absorbed ? ' (steady stack consumed)' : result.degraded ? ' (durability reduced)' : '') + '.',
        result.degraded ? 'bad' : 'warn');
    }
  }

  State.alchemy.consumable = null;
  State.alchemy.powder = false;
  if (stopAtAutoItemLimit()) return;
  if (!batchRates) saveState();
}
