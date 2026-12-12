const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function game() {
  const context = vm.createContext({ localStorage: { setItem() {} }, clearTimeout });
  for (const file of ['config', 'state', 'engine', 'auto']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', `${file}.js`), 'utf8'), context);
  }
  return vm.runInContext(`newGame(); ({
    State, Auto, baseChances, rateErrors, rateConfigurationError, computeChances, performAttempt, startAuto, autoResolve, countType
  })`, context);
}

const row = (success, destroy, degrade = 0) => ({ success, destroy, degrade });

test('decimal reset has no 1% floor; zero is allowed only at exactly 100% success', () => {
  const { baseChances, rateErrors } = game();
  for (const [success, vanish, reset] of [[90, 9.95, 0.05], [99.99, 0.009, 0.001], [100, 0, 0]]) {
    const chances = baseChances(row(success, vanish));
    assert.equal(chances.fail, reset);
    assert.deepEqual(Object.keys(rateErrors(chances)), []);
  }
  for (const vanish of [0.1, 0.11]) {
    const errors = rateErrors(baseChances(row(99.9, vanish)));
    assert.ok(errors.success && errors.destroy && errors.fail);
  }
  for (const value of ['', -0.01, 100.01, Infinity]) {
    assert.ok(rateErrors(baseChances(row(value, 0))).success);
  }
});

test('only the later level and the fields responsible for broken progression are marked', () => {
  const { baseChances, rateErrors } = game();
  const previous = baseChances(row(70.1, 10.1, 5));
  for (const [current, keys] of [
    [row(70.1, 10.1, 5), []],
    [row(70, 10.2, 5), []],
    [row(70.1, 11, 5), []],
    [row(70, 11, 5), []],
    [row(71, 9, 4), ['success', 'destroy', 'degrade', 'fail']]
  ]) {
    assert.deepEqual(Object.keys(rateErrors(baseChances(current), previous)).sort(), keys.sort());
  }
  // Check the combined-rate rule independently of the success progression rule.
  const errors = rateErrors({ ...previous, fail: 19 }, previous);
  assert.match(errors.fail, /Reset plus Vanish/);
});

test('invalid rates anywhere block manual, auto start, and an in-flight auto attempt without consuming items', () => {
  const { State, Auto, rateConfigurationError, performAttempt, startAuto, autoResolve, countType } = game();
  assert.equal(rateConfigurationError(), '');
  State.config.rates[5].success = 71;
  const index = State.inventory.slots.findIndex(slot => slot?.type === 'item');
  State.alchemy.itemIndex = index;
  const gear = State.inventory.slots[index];
  const inventory = JSON.stringify(State.inventory);
  assert.match(performAttempt(State.inventory, gear, State.character).error, /\+6/);
  startAuto();
  assert.equal(Auto.running, false);
  Auto.running = true;
  autoResolve(null);
  assert.equal(Auto.running, false);
  assert.match(Auto.stopReason, /\+6/);
  assert.equal(JSON.stringify(State.inventory), inventory);
  assert.equal(State.stats.attempts, 0);

  State.config.rates.fill(row(90, 9.95));
  const result = performAttempt(State.inventory, gear, State.character);
  assert.equal(result.chances.fail, 0.05);
  assert.equal(countType(State.inventory, 'elixir'), 99);
  assert.equal(countType(State.inventory, 'powder'), 99);
});

test('an active modifier that makes a rate impossible is rejected, not clamped', () => {
  const { State, computeChances, performAttempt } = game();
  State.config.rates.fill(row(100, 0));
  State.character.avatar = true;
  const gear = State.inventory.slots.find(slot => slot?.type === 'item');
  assert.equal(computeChances(0, State.character).success, 104);
  const inventory = JSON.stringify(State.inventory);
  assert.match(performAttempt(State.inventory, gear, State.character).error, /modified rates/);
  assert.equal(JSON.stringify(State.inventory), inventory);
});
