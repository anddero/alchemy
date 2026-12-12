const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function game({ items = 2, random = () => 0 } = {}) {
  const timers = new Map();
  let nextTimer = 0;
  const math = Object.create(Math);
  math.random = random;
  const elements = { 'btn-auto-start': {}, 'btn-auto-stop': {}, 'auto-status': {} };
  const context = vm.createContext({
    Math: math,
    localStorage: { setItem() {} },
    document: { addEventListener() {}, getElementById: id => elements[id] },
    setTimeout(callback) {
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
    State, Auto, startAuto, autoResolve, countType, renderAutoStatus, serialize, applySave
  })`, context);
  let remaining = items;
  api.State.inventory.slots = api.State.inventory.slots.map(slot =>
    slot?.type === 'item' && remaining-- <= 0 ? null : slot);
  api.State.stats.totalItems = items;
  api.State.config.rates.fill({ success: 50, destroy: 49, degrade: 0 });
  api.State.auto.target = 1;
  return {
    ...api, timers, elements,
    finish() {
      for (let steps = 0; steps < 200 && api.Auto.running; steps++) {
        const timer = timers.entries().next().value;
        assert.ok(timer, 'Running auto alchemy must schedule its next action');
        const [id, callback] = timer;
        timers.delete(id);
        callback();
      }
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

test('invalid saved limits are reported, and saves without the new setting remain unlimited', () => {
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
  sim.applySave(JSON.parse(JSON.stringify(save)));
  assert.equal(State.auto.itemLimit, 10);
  delete save.auto.itemLimit;
  sim.applySave(save);
  assert.equal(State.auto.itemLimit, 0);
});
