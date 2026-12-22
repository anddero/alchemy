/* Application state, containers and persistence. */

const State = {
  config: defaultConfig(),
  auto: defaultAutoConfig(),
  character: defaultCharacter(),
  inventory: null,
  storage: null,
  /** Alchemy window: the item stays in the inventory, only its slot index is selected. */
  alchemy: { itemIndex: null, consumable: null, powder: false },
  log: [],
  stats: emptyStats()
};

function makeContainer(cols, rows, pages, stackGear) {
  return {
    slots: new Array(cols * rows * pages).fill(null),
    cols,
    rows,
    stackGear: !!stackGear
  };
}

function containerPages(container) {
  return Math.max(1, Math.round(container.slots.length / (container.cols * container.rows)));
}

function resizeContainer(container, pages) {
  const size = container.cols * container.rows * pages;
  const slots = container.slots.filter(Boolean).slice(0, size);
  while (slots.length < size) slots.push(null);
  container.slots = slots;
}

function makeSpec(type, level, degraded, steady, lucky) {
  const gear = type === 'item';
  return {
    type,
    level: gear ? clamp(level || 0, 0, MAX_LEVEL) : 0,
    degraded: gear ? !!degraded : false,
    steady: gear ? clamp(Number(steady) || 0, 0, MAX_STEADY) : 0,
    lucky: gear ? clamp(Number(lucky) || 0, 0, MAX_LUCKY) : 0
  };
}

function specOf(slot) {
  return makeSpec(slot.type, slot.level, slot.degraded, slot.steady, slot.lucky);
}

function isStackable(container, type) {
  return ITEM_TYPES[type].stackable || (type === 'item' && container.stackGear);
}

function sameStack(slot, spec) {
  return !!slot && slot.type === spec.type && slot.level === spec.level &&
    !!slot.degraded === spec.degraded && (Number(slot.steady) || 0) === spec.steady &&
    (slot.lucky || 0) === spec.lucky;
}

function freeSlots(container) {
  return container.slots.reduce((n, s) => n + (s ? 0 : 1), 0);
}

/** Adds up to `qty` units of `spec`; returns how many were actually added. */
function addItems(container, spec, qty) {
  let remaining = Math.floor(qty);
  if (remaining <= 0) return 0;
  const stackable = isStackable(container, spec.type);

  if (stackable) {
    for (const slot of container.slots) {
      if (remaining <= 0) break;
      if (sameStack(slot, spec) && slot.qty < STACK_MAX) {
        const moved = Math.min(STACK_MAX - slot.qty, remaining);
        slot.qty += moved;
        remaining -= moved;
      }
    }
  }

  for (let i = 0; i < container.slots.length && remaining > 0; i++) {
    if (container.slots[i]) continue;
    const moved = stackable ? Math.min(STACK_MAX, remaining) : 1;
    container.slots[i] = {
      type: spec.type,
      level: spec.level,
      degraded: spec.degraded,
      steady: spec.steady,
      lucky: spec.lucky,
      qty: moved
    };
    remaining -= moved;
  }

  return Math.floor(qty) - remaining;
}

/** Removes up to `qty` units matching `spec`; returns how many were removed. */
function removeItems(container, spec, qty) {
  const total = Math.floor(qty);
  let remaining = total;
  for (let i = 0; i < container.slots.length && remaining > 0; i++) {
    const slot = container.slots[i];
    if (!sameStack(slot, spec)) continue;
    const moved = Math.min(slot.qty, remaining);
    slot.qty -= moved;
    remaining -= moved;
    if (slot.qty <= 0) container.slots[i] = null;
  }
  return total - remaining;
}

function countType(container, type) {
  return container.slots.reduce((n, s) => n + (s && s.type === type ? s.qty : 0), 0);
}

function findGearIndex(container, predicate) {
  return container.slots.findIndex(s => s && s.type === 'item' && (!predicate || predicate(s)));
}

/** Takes one unit out of a slot and returns its spec, or null. */
function takeOne(container, index) {
  const slot = container.slots[index];
  if (!slot) return null;
  const spec = specOf(slot);
  slot.qty -= 1;
  if (slot.qty <= 0) container.slots[index] = null;
  return spec;
}

/** The inventory item currently loaded in the alchemy window, if any. */
function selectedItem() {
  const index = State.alchemy.itemIndex;
  if (index == null) return null;
  const slot = State.inventory.slots[index];
  return slot && slot.type === 'item' ? slot : null;
}

/* ---------------- persistence ---------------- */

function serialize() {
  return {
    version: 2,
    config: State.config,
    auto: State.auto,
    character: State.character,
    inventory: State.inventory,
    storage: State.storage,
    alchemy: State.alchemy,
    log: State.log,
    stats: State.stats
  };
}

function saveState() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(serialize()));
  } catch (err) {
    console.warn('Could not save state', err);
  }
}

function applySave(data) {
  if (!data || typeof data !== 'object') return false;

  State.config = Object.assign(defaultConfig(), data.config);
  if (!Array.isArray(State.config.rates) || State.config.rates.length !== MAX_LEVEL) {
    State.config.rates = defaultRates();
  }
  State.config.modifiers = Object.assign(defaultModifiers(), State.config.modifiers);
  State.auto = Object.assign(defaultAutoConfig(), data.auto);
  State.character = Object.assign(defaultCharacter(), data.character);

  State.inventory = makeContainer(INVENTORY_COLS, INVENTORY_ROWS, State.config.inventoryPages, false);
  State.storage = makeContainer(STORAGE_COLS, STORAGE_ROWS, State.config.storagePages, true);
  if (data.inventory && Array.isArray(data.inventory.slots)) {
    State.inventory.slots = data.inventory.slots;
    resizeContainer(State.inventory, State.config.inventoryPages);
  }
  if (data.storage && Array.isArray(data.storage.slots)) {
    State.storage.slots = data.storage.slots;
    resizeContainer(State.storage, State.config.storagePages);
  }

  State.alchemy = Object.assign({ itemIndex: null, consumable: null, powder: false }, data.alchemy);
  State.log = Array.isArray(data.log) ? data.log.slice(-MAX_LOG_LINES) : [];
  State.stats = Object.assign(emptyStats(), data.stats);
  for (const bucket of Object.values(State.stats.levels)) {
    bucket.absorbed ??= 0;
  }
  State.stats.resumedAt = null;
  return true;
}

function newGame() {
  State.config = defaultConfig();
  State.auto = defaultAutoConfig();
  State.character = defaultCharacter();
  State.inventory = makeContainer(INVENTORY_COLS, INVENTORY_ROWS, State.config.inventoryPages, false);
  State.storage = makeContainer(STORAGE_COLS, STORAGE_ROWS, State.config.storagePages, true);
  State.alchemy = { itemIndex: null, consumable: null, powder: false };
  State.log = [];
  State.stats = emptyStats();

  // A small starting kit so the simulator is usable right away.
  addItems(State.inventory, makeSpec('elixir'), 100);
  addItems(State.inventory, makeSpec('powder'), 100);
  addItems(State.inventory, makeSpec('lucky'), 100);
  addItems(State.inventory, makeSpec('steady'), 100);
  addItems(State.inventory, makeSpec('item', 0, false, false, 0), 20);}

function loadState() {
  let raw = null;
  try {
    raw = localStorage.getItem(SAVE_KEY);
  } catch (err) {
    raw = null;
  }
  if (raw) {
    try {
      if (applySave(JSON.parse(raw))) return;
    } catch (err) {
      console.warn('Corrupt save, starting fresh', err);
    }
  }
  newGame();
}
