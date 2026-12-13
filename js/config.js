/* Static definitions and default configuration. */

const MAX_LEVEL = 22;
const MAX_LUCKY = 6;
const MAX_STEADY = 6;
const MAX_LOG_LINES = 200;
const STACK_MAX = 1000000;
const SAVE_KEY = 'silkroad-alchemy-sim';

const INVENTORY_COLS = 4;
const INVENTORY_ROWS = 8;
const STORAGE_COLS = 6;
const STORAGE_ROWS = 5;

const ITEM_TYPES = {
  item:   { key: 'item',   label: 'Item',         icon: 'icons/item.png',   stackable: false },
  elixir: { key: 'elixir', label: 'Elixir',       icon: 'icons/elixir.png', stackable: true },
  lucky:  { key: 'lucky',  label: 'Lucky Stone',  icon: 'icons/lucky.png',  stackable: true },
  steady: { key: 'steady', label: 'Steady Stone', icon: 'icons/steady.png', stackable: true },
  powder: { key: 'powder', label: 'Lucky Powder', icon: 'icons/powder.png', stackable: true }
};

const STONE_TYPES = ['lucky', 'steady'];
const MATERIAL_TYPES = ['elixir', 'powder', 'lucky', 'steady'];

const MODIFIER_KEYS = ['lucky', 'avatar', 'premium', 'jobsuit'];

const MODIFIER_LABELS = {
  lucky: 'Lucky Stone',
  avatar: 'Avatar',
  premium: 'Premium',
  jobsuit: 'Job Suit'
};

const BUFFS = [
  { key: 'avatar', label: 'Avatar', icon: 'icons/avatar.png' },
  { key: 'premium', label: 'Premium', icon: 'icons/premium.png' },
  { key: 'jobsuit', label: 'Job Suit', icon: 'icons/jobsuit.svg' }
];

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function defaultDegrade(level) {
  if (level <= 5) return 0;
  if (level <= 8) return 10;
  if (level <= 12) return 20;
  if (level <= 16) return 30;
  if (level <= 18) return 40;
  return 50;
}

/** Base chances per level, assuming an attempt with an elixir and a lucky powder. */
function defaultRates() {
  const rates = [
    [100, 0], [100, 0], [100, 0], [100, 0], [100, 0],
    [79.8, 19.2], [72.9, 21.3], [67.6, 23.3], [63, 25.4],
    [56.7, 27.4], [44.9, 34.4], [34.2, 38.4], [21.7, 43.1],
    [8.6, 47.7], [8, 56], [6, 63], [3, 70], [1, 77],
    [0, 84], [0, 91], [0, 98], [0, 99]
  ];
  return rates.map(([success, destroy], i) => ({
    success,
    destroy,
    degrade: defaultDegrade(i + 1)
  }));
}

function defaultModifiers() {
  return {
    lucky:   { success: 4,  destroy: -4,  degrade: 0 },
    avatar:  { success: 4,  destroy: -4,  degrade: 0 },
    premium: { success: 10, destroy: -10, degrade: 0 },
    jobsuit: { success: 1,  destroy: -1,  degrade: 0 }
  };
}

function defaultConfig() {
  return {
    rates: defaultRates(),
    modifiers: defaultModifiers(),
    fastAuto: false,
    speedMs: 5500,
    inventoryPages: 3,
    storagePages: 5
  };
}

function defaultAutoConfig() {
  return {
    target: 14,
    itemLimit: 0,
    // Both stone thresholds are inclusive current item levels: 5 means before the +6 attempt.
    luckyFrom: 9,
    luckyStacks: 1,
    steadyFrom: 5,
    steadyStacks: 1,
    autoStore: true,
    actionDelayMs: 100,
    refill: false,
    refillAmount: 100,
    refillItems: 10
  };
}

function defaultCharacter() {
  return { avatar: false, premium: false, jobsuit: false };
}

function emptyStats() {
  return {
    elapsedMs: 0,
    resumedAt: null,
    attempts: 0,
    successes: 0,
    failures: 0,
    destructions: 0,
    degradations: 0,
    itemsAttempted: 0,
    totalItems: 0,
    itemsDestroyed: 0,
    itemsReachedTarget: 0,
    elixirsUsed: 0,
    powdersUsed: 0,
    luckyUsed: 0,
    steadyUsed: 0,
    bestLevel: 0,
    levels: {} // level -> { attempts, successes, failures, destructions, degradations, absorbed }
  };
}

function formatNumber(n) {
  return Number(n || 0).toLocaleString('en-US');
}

function statsElapsedSeconds(stats) {
  const running = stats.resumedAt ? Date.now() - stats.resumedAt : 0;
  return (stats.elapsedMs + running) / 1000;
}

function statsResume(stats) {
  if (!stats.resumedAt) stats.resumedAt = Date.now();
}

function statsPause(stats) {
  if (!stats.resumedAt) return;
  stats.elapsedMs += Date.now() - stats.resumedAt;
  stats.resumedAt = null;
}
