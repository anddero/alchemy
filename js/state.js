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
  return { ...State };
}

function saveState() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(serialize()));
  } catch (err) {
    console.warn('Could not save state', err);
  }
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

// Use the current defaults for fixed fields and predicates for variable fields.
function matchesSaveShape(value, shape) {
  if (typeof shape === 'function') return shape(value);
  if (typeof shape === 'number') return Number.isSafeInteger(value) && value >= 0;
  if (!isRecord(shape)) return typeof value === typeof shape;
  return isRecord(value) && Object.keys(value).length === Object.keys(shape).length &&
    Object.entries(shape).every(([key, field]) => Object.hasOwn(value, key) && matchesSaveShape(value[key], field));
}

function validSavedContainer(container, cols, rows, pages, stackGear) {
  const fields = { ...makeSpec('item'), qty: 1 };
  function validSlot(slot) {
    if (slot === null) return true;
    if (!isRecord(slot) || typeof slot.type !== 'string' || !Object.hasOwn(ITEM_TYPES, slot.type)) return false;
    const shape = Object.hasOwn(slot, 'counted') ? { ...fields, counted: false } : fields;
    return matchesSaveShape(slot, shape) && slot.level <= MAX_LEVEL &&
      slot.steady <= MAX_STEADY && slot.lucky <= MAX_LUCKY &&
      slot.qty > 0 && slot.qty <= (isStackable(container, slot.type) ? STACK_MAX : 1);
  }
  return matchesSaveShape(container, {
    cols: n => n === cols, rows: n => n === rows, stackGear: flag => flag === stackGear,
    slots: slots => Array.isArray(slots) && slots.length === cols * rows * pages && slots.every(validSlot)
  });
}

function validSave(data) {
  const rate = value => value === '' || Number.isFinite(value);
  const row = { success: rate, destroy: rate, degrade: rate };
  const bucket = emptyLevelStats();
  return matchesSaveShape(data, {
    config: {
      ...defaultConfig(),
      inventoryPages: n => Number.isInteger(n) && n >= 1 && n <= 10,
      storagePages: n => Number.isInteger(n) && n >= 1 && n <= 20,
      rates: rows => Array.isArray(rows) && rows.length === MAX_LEVEL && rows.every(r => matchesSaveShape(r, row)),
      modifiers: Object.fromEntries(MODIFIER_KEYS.map(key => [key, row]))
    },
    auto: defaultAutoConfig(),
    character: defaultCharacter(),
    inventory: c => validSavedContainer(c, INVENTORY_COLS, INVENTORY_ROWS, data.config.inventoryPages, false),
    storage: c => validSavedContainer(c, STORAGE_COLS, STORAGE_ROWS, data.config.storagePages, true),
    alchemy: {
      itemIndex: i => i === null || (Number.isInteger(i) && data.inventory.slots[i]?.type === 'item'),
      consumable: type => type === null || type === 'elixir' || STONE_TYPES.includes(type),
      powder: false
    },
    log: log => Array.isArray(log) && log.length <= MAX_LOG_LINES &&
      log.every(entry => matchesSaveShape(entry, { time: '', message: '', kind: '' })),
    stats: {
      ...emptyStats(),
      resumedAt: time => time === null || Number.isSafeInteger(time),
      levels: levels => isRecord(levels) && Object.entries(levels).every(([level, counts]) =>
        /^(0|[1-9]\d*)$/.test(level) && Number(level) < MAX_LEVEL && matchesSaveShape(counts, bucket))
    }
  });
}

function applySave(data) {
  if (!validSave(data)) return false;
  Object.assign(State, data);
  State.stats.resumedAt = null;
  return true;
}

function applySaveText(raw) {
  try {
    return applySave(JSON.parse(raw));
  } catch (err) {
    if (!(err instanceof SyntaxError)) throw err;
    return false;
  }
}

function resetState() {
  State.config = defaultConfig();
  State.auto = defaultAutoConfig();
  State.character = defaultCharacter();
  State.inventory = makeContainer(INVENTORY_COLS, INVENTORY_ROWS, State.config.inventoryPages, false);
  State.storage = makeContainer(STORAGE_COLS, STORAGE_ROWS, State.config.storagePages, true);
  State.alchemy = { itemIndex: null, consumable: null, powder: false };
  State.log = [];
  State.stats = emptyStats();
}

function newGame() {
  resetState();
  // A small starting kit so the simulator is usable right away.
  addItems(State.inventory, makeSpec('elixir'), 100);
  addItems(State.inventory, makeSpec('powder'), 100);
  addItems(State.inventory, makeSpec('lucky'), 100);
  addItems(State.inventory, makeSpec('steady'), 100);
  State.stats.totalItems = addItems(State.inventory, makeSpec('item'), 20);
}

function clearSavedState() {
  try {
    localStorage.removeItem(SAVE_KEY);
    return true;
  } catch (err) {
    console.warn('Could not remove saved state', err);
    return false;
  }
}

function loadState() {
  let raw;
  try {
    raw = localStorage.getItem(SAVE_KEY);
  } catch (err) {
    console.warn('Could not read saved state', err);
    return newGame();
  }
  if (raw !== null) {
    if (applySaveText(raw)) return;
    console.warn('Invalid or incompatible save, starting fresh.');
    clearSavedState();
  }
  newGame();
}
