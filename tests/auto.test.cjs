const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function game({ items = 2, random = () => 0, now = () => 0 } = {}) {
  const timers = new Map();
  const delays = [];
  let saves = 0;
  let nextTimer = 0;
  const math = Object.create(Math);
  math.random = random;
  const elements = { 'btn-auto-start': {}, 'btn-auto-stop': {}, 'auto-status': {} };
  const context = vm.createContext({
    Math: math,
    performance: { now },
    localStorage: { setItem() { saves++; } },
    document: { addEventListener() {}, getElementById: id => elements[id] },
    setTimeout(callback, delay) {
      delays.push(delay);
      const id = ++nextTimer;
      timers.set(id, callback);
      return id;
    },
    clearTimeout(id) { timers.delete(id); }
  });
  for (const file of ['config', 'state', 'engine', 'auto', 'ui']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', `${file}.js`), 'utf8'), context);
  }
  const api = vm.runInContext(`newGame(); ({
    State, Auto, startAuto, setFastAuto, autoResolve, countType, renderAutoStatus, serialize, applySave
  })`, context);
  let remaining = items;
  api.State.inventory.slots = api.State.inventory.slots.map(slot =>
    slot?.type === 'item' && remaining-- <= 0 ? null : slot);
  api.State.stats.totalItems = items;
  api.State.config.rates = api.State.config.rates.map(() => ({ success: 50, destroy: 49, degrade: 0 }));
  api.State.auto.target = 1;
  return {
    ...api, timers, elements, delays, get saves() { return saves; },
    step() {
      const timer = timers.entries().next().value;
      assert.ok(timer, 'Running auto alchemy must schedule its next action');
      const [id, callback] = timer;
      timers.delete(id);
      callback();
    },
    finish(maxSteps = 200) {
      for (let steps = 0; steps < maxSteps && api.Auto.running; steps++) this.step();
      assert.equal(api.Auto.running, false, 'Auto alchemy must stop within the test action budget');
    }
  };
}

test('limit counts existing totals and completed items, not resets or intermediate successes', () => {
  const rolls = [0.995, 0.9, 0, 0, 0.75];
  const sim = game({ items: 3, random: () => {
    assert.ok(rolls.length, 'No extra attempts should occur after reaching the limit');
    return rolls.shift();
  } });
  const { State, Auto } = sim;
  State.stats.itemsDestroyed = 1;
  State.stats.itemsReachedTarget = 1;
  State.auto.target = 2;
  State.auto.itemLimit = 4;
  State.auto.refill = true;
  sim.startAuto();
  sim.finish();
  assert.match(Auto.stopReason, /Item limit reached: 4 \/ 4/);
  assert.equal(State.stats.attempts, 4);
  assert.equal(State.stats.failures, 1);
  assert.equal(State.stats.itemsDestroyed, 2);
  assert.equal(State.stats.itemsReachedTarget, 2);
  assert.equal(State.stats.totalItems, 3);
  assert.equal(sim.countType(State.inventory, 'elixir'), 96);
  assert.equal(sim.timers.size, 0);
  assert.equal(rolls.length, 0);
});

test('both stones set to +5 first apply on the +5 item before the +6 attempt', () => {
  const sim = game({ items: 1 });
  const { State, Auto } = sim;
  Object.assign(State.auto, { target: 7, itemLimit: 1, luckyFrom: 5, steadyFrom: 5 });
  const item = State.inventory.slots.find(slot => slot?.type === 'item');
  item.level = 4;
  const attempts = [], logs = [];
  Auto.onProgress = () => {
    if (State.alchemy.consumable === 'elixir') attempts.push([item.level, item.lucky, item.steady]);
  };
  Auto.onLog = message => logs.push(message);
  sim.startAuto();
  sim.finish();
  assert.deepEqual(attempts, [[4, 0, 0], [5, 1, 1], [6, 1, 1]]);
  assert.equal(State.stats.luckyUsed, 2);
  assert.equal(State.stats.steadyUsed, 1);
  for (const stone of ['Lucky Stone', 'Steady Stone']) {
    assert.ok(logs.some(line => line.includes(`${stone} applied to item at +5, before attempting +6`)));
  }
});

test('fast and timed runs produce identical outcomes, inventory and storage for the same rolls', () => {
  function run(fast) {
    let i = 0;
    const rolls = [0.999, 0.01, 0.75, 0.02, 0.52, 0.565, 0.88, 0.39, 0.21, 0.03];
    const sim = game({ random: () => rolls[i++ % rolls.length] });
    const { State } = sim;
    Object.assign(State.auto, { target: 3, itemLimit: 12, luckyFrom: 1, steadyFrom: 1, refill: true, refillItems: 2 });
    State.config.rates.forEach(r => { r.degrade = 100; });
    State.character.premium = true;
    if (fast) sim.Auto.onLog = message => assert.fail(`Unexpected fast-mode log: ${message}`);
    sim.setFastAuto(fast);
    sim.startAuto();
    sim.finish(1000);
    const { elapsedMs, resumedAt, ...stats } = State.stats;
    for (const key of ['itemsDestroyed', 'itemsReachedTarget', 'failures', 'luckyUsed', 'steadyUsed']) assert.ok(stats[key] > 0, key);
    return JSON.parse(JSON.stringify({ stats, inventory: State.inventory, storage: State.storage, rollsUsed: i }));
  }
  assert.deepEqual(run(true), run(false));
});

test('fast mode yields without action delays and publishes and saves only at checkpoints and stop', () => {
  const sim = game();
  const { State, Auto } = sim;
  Object.assign(State.auto, { itemLimit: 2103, refill: true });
  sim.setFastAuto(true);
  const updates = [];
  Auto.onUpdate = () => updates.push(State.stats.attempts);
  Auto.onLog = () => assert.fail('Unexpected per-action log');
  Auto.onProgress = () => assert.fail('Unexpected animation');
  sim.startAuto();
  sim.finish();
  assert.deepEqual(updates, [0, 1000, 2000, 2103]);
  assert.equal(sim.saves, 3);
  assert.ok(sim.delays.length > 0 && sim.delays.every(ms => ms === 0));
  assert.equal(sim.timers.size, 0);
});

test('switching speed during a pending enhancement preserves the item and rechecks edits between slices', () => {
  let time = 0;
  const sim = game({ now: () => time++ });
  const { State, Auto } = sim;
  State.auto.refill = true;
  let progress = 0;
  Auto.onProgress = () => { progress++; };
  const stageEnhancement = () => {
    const previous = progress;
    for (let i = 0; i < 10 && progress === previous; i++) sim.step();
    assert.equal(progress, previous + 1);
  };
  sim.startAuto();
  stageEnhancement();
  assert.equal(State.stats.attempts, 0);
  sim.setFastAuto(true);
  assert.equal(sim.timers.size, 1);
  sim.step();
  assert.ok(Auto.running && State.stats.attempts > 0 && State.stats.attempts < 1000);
  const staged = State.inventory.slots[State.alchemy.itemIndex];
  assert.equal(State.stats.itemsAttempted, State.stats.itemsReachedTarget + Number(staged?.level === 0));
  assert.equal(sim.countType(State.inventory, 'elixir'), 100 - State.stats.attempts);
  sim.setFastAuto(false);
  stageEnhancement();
  assert.equal(sim.delays.at(-1), State.config.speedMs);
  sim.setFastAuto(true);
  const attempts = State.stats.attempts;
  const elixirs = sim.countType(State.inventory, 'elixir');
  const errors = [];
  Auto.onLog = (message, kind) => errors.push([message, kind]);
  State.config.rates[5].success = 101;
  sim.step();
  assert.match(Auto.stopReason, /Invalid base rates/);
  assert.deepEqual(errors, [[`Session ended: ${Auto.stopReason}`, 'bad']]);
  assert.equal(State.stats.attempts, attempts);
  assert.equal(sim.countType(State.inventory, 'elixir'), elixirs);
  assert.equal(sim.timers.size, 0);
});

test('auto-refill continues across batches until the item limit, then schedules no further action', () => {
  for (const random of [() => 0, () => 0.75]) {
    const sim = game({ items: 1, random });
    const { State, Auto } = sim;
    State.auto.refill = true;
    State.auto.refillItems = 1;
    State.auto.itemLimit = 3;
    sim.startAuto();
    sim.finish();
    assert.match(Auto.stopReason, /Item limit reached: 3 \/ 3/);
    assert.equal(State.stats.itemsReachedTarget + State.stats.itemsDestroyed, 3);
    assert.equal(State.stats.totalItems, 3);
    assert.equal(State.stats.attempts, 3);
    assert.equal(sim.timers.size, 0);
  }
});

test('without auto-refill, items can run out before a positive limit or with the default unlimited setting', () => {
  for (const limit of [0, 5]) {
    const sim = game();
    const { State, Auto } = sim;
    State.auto.itemLimit = limit;
    sim.startAuto();
    sim.finish();
    assert.match(Auto.stopReason, /No more items to enhance/);
    assert.equal(State.stats.itemsReachedTarget, 2);
    assert.equal(State.stats.totalItems, 2);
  }
});

test('an already reached limit blocks starting and in-flight attempts or stone applications without consuming materials', () => {
  const sim = game();
  const { State, Auto } = sim;
  State.auto.itemLimit = 2;
  State.stats.itemsDestroyed = 1;
  State.stats.itemsReachedTarget = 1;
  const inventory = JSON.stringify(State.inventory);
  sim.startAuto();
  assert.equal(Auto.running, false);
  assert.match(Auto.stopReason, /Item limit reached/);
  for (const stone of [null, 'lucky']) {
    State.alchemy.itemIndex = State.inventory.slots.findIndex(slot => slot?.type === 'item');
    Auto.running = true;
    sim.autoResolve(stone);
    assert.equal(Auto.running, false);
  }
  assert.equal(JSON.stringify(State.inventory), inventory);
  assert.equal(State.stats.attempts, 0);
  assert.equal(sim.timers.size, 0);
  sim.renderAutoStatus();
  assert.equal(sim.elements['btn-auto-start'].disabled, true);
  State.auto.itemLimit = 3;
  sim.renderAutoStatus();
  assert.equal(sim.elements['btn-auto-start'].disabled, false);
});

test('invalid item limits are reported and saves missing the limit are rejected', () => {
  const sim = game();
  const { State, Auto } = sim;
  for (const limit of [-1, 0.5, '2', NaN]) {
    State.auto.itemLimit = limit;
    sim.startAuto();
    assert.equal(Auto.running, false);
    assert.match(Auto.stopReason, /Invalid item limit/);
    assert.equal(State.stats.attempts, 0);
  }
  State.auto.itemLimit = 10;
  const save = sim.serialize();
  assert.equal(sim.applySave(JSON.parse(JSON.stringify(save))), true);
  assert.equal(State.auto.itemLimit, 10);
  delete save.auto.itemLimit;
  assert.equal(sim.applySave(save), false);
  assert.equal(State.auto.itemLimit, 10);
});
