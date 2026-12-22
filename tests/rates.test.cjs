const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function game(elements = {}, localStorage = { setItem() {} }) {
  const context = vm.createContext({
    localStorage, clearTimeout,
    document: { addEventListener() {}, getElementById: id => elements[id] }
  });
  for (const file of ['config', 'state', 'engine', 'auto', 'ui']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', `${file}.js`), 'utf8'), context);
  }
  return vm.runInContext(`newGame(); ({
    State, Auto, baseChances, rateErrors, rateConfigurationError, computeRates, computeChances,
    performAttempt, startAuto, autoResolve, countType, renderCalcTable, validateRatesTable,
    enhanceAvailability, applySelectedStone, recordAttempt, renderStats, applySave, serialize, loadState, resetState
  })`, context);
}

const row = (success, destroy, degrade = 0) => ({ success, destroy, degrade });

test('per-level Red and Red Prevention rates use failures, while outcome rates use attempts', () => {
  const table = {};
  const { State, performAttempt, recordAttempt, renderStats } = game({ 'stats-block': {}, 'stats-levels': table });
  function attempt(level, chances, steady = 0) {
    const result = performAttempt(State.inventory, { level, steady }, State.character, chances);
    recordAttempt(State.stats, result.level, result);
  }
  attempt(0, row(100, 0), 1);
  attempt(5, row(100, 0));
  attempt(5, row(100, 0));
  attempt(5, row(0, 100));
  attempt(5, row(0, 0), 1);
  attempt(5, row(0, 0, 100));
  attempt(5, row(0, 0, 100), 1);
  attempt(5, row(0, 0, 100), 1);
  renderStats();

  const rows = Array.from(table.innerHTML.matchAll(/<tr>(.*?)<\/tr>/g), match =>
    Array.from(match[1].matchAll(/<t[hd][^>]*>(.*?)<\/t[hd]>/g), cell => cell[1]));
  assert.deepEqual(rows, [
    ['Attempted level', 'Attempts', 'Success', 'Fail', 'Destroyed', 'Red', 'Red prevention',
      'Success Rate', 'Failure Rate', 'Destruction Rate', 'Red Rate', 'Red Prevention Rate'],
    ['+1', '1', '1', '0', '0', '0', '0', '100.0%', '0.0%', '0.0%', '0.0%', '0.0%'],
    ['+6', '7', '2', '4', '1', '1', '2', '28.6%', '57.1%', '14.3%', '25.0%', '50.0%']
  ]);
});

test('current saves round-trip statistics, slot positions and unfinished rate edits without a version', () => {
  const { State, applySave, serialize, recordAttempt } = game();
  recordAttempt(State.stats, 5, { outcome: 'fail', absorbed: true, consumed: { elixir: 1, powder: 1 } });
  State.inventory.slots[4] = null;
  State.inventory.slots[5].counted = true;
  State.alchemy.itemIndex = 5;
  State.config.rates[0].success = '';
  State.config.modifiers.avatar.success = -1.5;
  const save = JSON.parse(JSON.stringify(serialize()));
  assert.ok(!('version' in save));
  assert.equal(applySave(save), true);
  assert.equal(State.stats.levels[5].absorbed, 1);
  assert.equal(State.inventory.slots[4], null);
  assert.equal(State.inventory.slots[5].counted, true);
  assert.equal(State.config.rates[0].success, '');
  assert.equal(State.config.modifiers.avatar.success, -1.5);
});

test('reset restores defaults without adding the first-visit kit or counting any items', () => {
  const { State, resetState, serialize, applySave } = game();
  const expected = JSON.parse(JSON.stringify(serialize()));
  expected.inventory.slots.fill(null);
  expected.stats.totalItems = 0;

  State.config.rates[0].success = '';
  State.config.modifiers.avatar.success = 99;
  State.config.fastAuto = true;
  State.auto.itemLimit = 10;
  State.character.premium = true;
  State.storage.slots[0] = State.inventory.slots[0];
  State.alchemy.itemIndex = 4;
  State.log.push({ time: '12:00:00', message: 'Old session', kind: 'info' });
  State.stats.attempts = 10;

  resetState();
  const reset = JSON.parse(JSON.stringify(serialize()));
  assert.deepEqual(reset, expected);
  assert.equal(applySave(reset), true);
});

test('incompatible imports leave the active game untouched and incompatible stored saves are discarded', () => {
  const storage = new Map();
  const { State, applySave, serialize, loadState, recordAttempt } = game({}, {
    getItem: key => storage.get(key) ?? null,
    removeItem: key => storage.delete(key)
  });
  State.character.avatar = true;
  recordAttempt(State.stats, 5, { outcome: 'fail', absorbed: true, consumed: { elixir: 1, powder: 1 } });
  const original = JSON.stringify(serialize());
  for (const change of [
    save => { save.version = 2; },
    save => { delete save.stats.levels[5].absorbed; },
    save => { save.stats.levels[5].absorbed = '1'; },
    save => { save.config.rates.pop(); },
    save => { delete save.config.modifiers.lucky; },
    save => { save.inventory.slots[4].steady = false; },
    save => { save.storage.slots.pop(); }
  ]) {
    const save = JSON.parse(original);
    save.character.avatar = false;
    change(save);
    assert.equal(applySave(save), false);
    assert.equal(JSON.stringify(serialize()), original);
  }
  const incompatible = JSON.parse(original);
  delete incompatible.stats.levels[5].absorbed;
  for (const raw of [JSON.stringify(incompatible), '{']) {
    storage.set('silkroad-alchemy-sim', raw);
    loadState();
    assert.equal(storage.size, 0);
    assert.equal(State.character.avatar, false);
    assert.equal(State.stats.attempts, 0);
    assert.equal(State.stats.totalItems, 20);
  }
});

test('default base rates match the real-game-adjusted +5 steady and +9 lucky simulation', () => {
  const { State, rateConfigurationError, computeChances } = game();
  const expected = [
    [100, 0], [100, 0], [100, 0], [100, 0], [77.4, 0],
    [77.4, 18.4], [77.4, 18.4], [77.4, 18.7], [36.1, 39.1],
    [36.1, 39.1], [31.4, 42.3], [31.4, 42.8], [31.4, 42.8],
    [31.4, 42.8], [8, 56], [6, 63], [3, 70], [1, 77],
    [0, 84], [0, 91], [0, 98], [0, 99]
  ];
  assert.deepEqual(Array.from(State.config.rates, r => [r.success, r.destroy]), expected);
  assert.deepEqual(Array.from(State.config.rates, r => r.degrade),
    [0, 0, 0, 0, 0, 5.8, 95.3, 95.3, 95.3, 95.3, 95.3, 98, 98, 100, 100, 100, 100, 100, 100, 100, 100, 100]);
  assert.equal(rateConfigurationError(), '');
  const attempt4 = computeChances(4, { avatar: true, premium: true });
  assert.ok(Math.abs(attempt4.success - 91.4) < 1e-9);
  assert.equal(attempt4.destroy, 0);
  const chances = computeChances(10, { lucky: 1, avatar: true, premium: true });
  assert.ok(Math.abs(chances.success - 49.4) < 1e-9);
  assert.ok(Math.abs(chances.destroy - 24.3) < 1e-9);
});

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
  State.config.rates[5].success = 101;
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

test('success and vanish caps are applied after all modifiers and used by enhancement', () => {
  const { State, computeRates, computeChances, performAttempt, rateConfigurationError } = game();
  assert.equal(rateConfigurationError(), '');
  const ctx = { lucky: 6, avatar: true, premium: true, jobsuit: true };
  for (let level = 0; level < 4; level++) {
    const { chances, capped } = computeRates(level, ctx);
    assert.equal(chances.success, 100);
    assert.equal(chances.destroy, 0);
    assert.equal(chances.fail, 0);
    assert.equal(capped.success, 119);
    assert.equal(capped.destroy, -19);
  }
  State.config.rates.fill(row(95, 2));
  State.config.modifiers.lucky = row(10, -10);
  State.config.modifiers.avatar = row(-10, 10);
  const net = computeRates(0, { lucky: 1, avatar: true });
  assert.equal(net.chances.success, 95);
  assert.equal(net.chances.destroy, 2);
  assert.deepEqual(Object.keys(net.capped), []);

  State.config.rates.fill(row(100, 0));
  State.config.modifiers.avatar = row(4, -4);
  State.character.avatar = true;
  const gear = State.inventory.slots.find(slot => slot?.type === 'item');
  assert.equal(computeChances(0, State.character).success, 100);
  const result = performAttempt(State.inventory, gear, State.character);
  assert.equal(result.outcome, 'success');
  assert.equal(result.chances.success, 100);
  assert.equal(result.chances.destroy, 0);
  assert.equal(gear.level, 1);
});

test('one to six lucky stacks give the same bonus and each attempt consumes just one stack', () => {
  const { State, computeRates, performAttempt, rateConfigurationError } = game();
  State.config.rates.fill(row(70, 20));
  State.config.modifiers.lucky.degrade = 20;
  assert.equal(rateConfigurationError(), '');
  const withoutLucky = computeRates(0, { lucky: 0 });
  const withLucky = computeRates(0, { lucky: 1 });
  assert.equal(withoutLucky.chances.success, 70);
  assert.equal(withoutLucky.chances.destroy, 20);
  assert.equal(withoutLucky.chances.degrade, 0);
  assert.equal(withLucky.chances.success, 74);
  assert.equal(withLucky.chances.destroy, 16);
  assert.equal(withLucky.chances.degrade, 20);
  const gear = State.inventory.slots.find(slot => slot?.type === 'item');
  for (let stacks = 1; stacks <= 6; stacks++) {
    assert.deepEqual(computeRates(0, { lucky: stacks }), withLucky);
    gear.level = 0;
    gear.lucky = stacks;
    const result = performAttempt(State.inventory, gear, State.character);
    assert.deepEqual(result.chances, withLucky.chances);
    assert.equal(gear.lucky, stacks - 1);
  }
});

test('inactive combinations block manual, auto, and stone actions without consuming materials', () => {
  for (const [modifier, delta, label] of [['avatar', -1, /Avatar/], ['lucky', -1, /Lucky on/]]) {
    const elements = { 'alchemy-result': {} };
    const {
      State, Auto, rateConfigurationError, performAttempt, startAuto, autoResolve,
      enhanceAvailability, applySelectedStone
    } = game(elements);
    State.config.rates.fill(row(70, 20));
    State.config.modifiers[modifier].degrade = delta;
    const index = State.inventory.slots.findIndex(slot => slot?.type === 'item');
    State.alchemy.itemIndex = index;
    State.alchemy.consumable = 'lucky';
    const gear = State.inventory.slots[index];
    const inventory = JSON.stringify(State.inventory);
    const error = rateConfigurationError();
    assert.match(error, /modified rates/);
    assert.match(error, label);
    assert.equal(enhanceAvailability(error).ok, false);
    assert.equal(performAttempt(State.inventory, gear, State.character).error, error);
    applySelectedStone(gear, 'lucky');
    assert.equal(elements['alchemy-result'].textContent, error);
    startAuto();
    assert.equal(Auto.running, false);
    for (const stone of [null, 'lucky']) {
      Auto.running = true;
      autoResolve(stone);
      assert.equal(Auto.running, false);
      assert.equal(Auto.stopReason, error);
    }
    assert.equal(JSON.stringify(State.inventory), inventory);
    assert.equal(State.stats.attempts, 0);
  }
});

test('calculated table shows capped values, per-cell errors, and errors hidden by display options', () => {
  const elements = {
    'calc-table': {}, 'calc-filters': { children: [1] }, 'calc-rate-error': {},
    'calc-show-red': { checked: true }
  };
  for (let i = 0; i < 5; i++) elements[`calc-col-${i}`] = { checked: true };
  const { State, renderCalcTable } = game(elements);
  renderCalcTable();
  assert.match(elements['calc-table'].innerHTML, /class="rate-capped"[^>]*title="Success capped from 104% to 100%/);
  assert.match(elements['calc-table'].innerHTML, /Vanish capped from -4% to 0%/);
  assert.match(elements['calc-table'].innerHTML, /title="Assumes: Lucky Powder \+ Lucky Stone \+ Avatar\.">Avatar<\/th>/);
  assert.doesNotMatch(elements['calc-table'].innerHTML, /aria-invalid="true"/);
  assert.equal(elements['calc-rate-error'].textContent, '');

  State.config.modifiers.avatar.degrade = -1;
  renderCalcTable();
  assert.match(elements['calc-table'].innerHTML, /aria-invalid="true" title="Durability reduced must be a number from 0 to 100\.">-1</);
  assert.match(elements['calc-table'].innerHTML, /<th>Red<\/th>/);
  assert.match(elements['calc-rate-error'].textContent, /Avatar/);
  elements['calc-show-red'].checked = false;
  renderCalcTable();
  assert.doesNotMatch(elements['calc-table'].innerHTML, /<th>Red<\/th>|aria-invalid="true"/);
  assert.match(elements['calc-rate-error'].textContent, /Avatar/);
  for (let i = 1; i < 5; i++) elements[`calc-col-${i}`].checked = false;
  renderCalcTable();
  assert.doesNotMatch(elements['calc-table'].innerHTML, /aria-invalid="true"/);
  assert.match(elements['calc-rate-error'].textContent, /Avatar/);
});

test('low-level destruction warnings do not block enhancement or adjust the rates', () => {
  const { State, rateConfigurationError, enhanceAvailability, performAttempt } = game();
  State.config.rates.fill(row(70, 20));
  const index = State.inventory.slots.findIndex(slot => slot?.type === 'item');
  State.alchemy = { itemIndex: index, consumable: 'elixir', powder: true };
  assert.equal(rateConfigurationError(), '');
  assert.equal(enhanceAvailability(rateConfigurationError()).ok, true);
  const result = performAttempt(State.inventory, State.inventory.slots[index], State.character);
  assert.equal(result.error, undefined);
  assert.equal(result.chances.destroy, 20);
});

test('both tables warn only on nonzero destruction at rows +1 through +5 and clear resolved warnings', () => {
  const elements = {
    'calc-table': {}, 'calc-filters': { children: [1] }, 'calc-rate-error': {},
    'calc-show-red': { checked: true }
  };
  for (let i = 0; i < 5; i++) elements[`calc-col-${i}`] = { checked: i === 0 };
  const { State, renderCalcTable, validateRatesTable } = game(elements);
  State.config.rates.fill(row(70, 20));
  const rows = State.config.rates.map(() => {
    const fields = ['success', 'destroy', 'fail', 'degrade'].map(key => ({
      dataset: { rate: key }, classes: {}, attributes: {},
      get classList() { return { toggle: (name, value) => { this.classes[name] = value; } }; },
      setAttribute(name, value) { this.attributes[name] = value; },
      setCustomValidity(message) { this.validityMessage = message; }
    }));
    return { fields, classList: { toggle() {} }, querySelectorAll: () => fields };
  });
  elements['rates-table'] = { tBodies: [{ rows }] };
  validateRatesTable();
  renderCalcTable();
  for (const [level, tr] of rows.entries()) {
    const vanish = tr.fields.find(field => field.dataset.rate === 'destroy');
    assert.equal(vanish.classes['rate-warning'], level < 5);
    assert.equal(vanish.attributes['aria-invalid'], 'false');
    assert.equal(vanish.validityMessage, '');
    if (level < 5) assert.match(vanish.title, /should be 0%/);
  }
  assert.equal((elements['calc-table'].innerHTML.match(/class="rate-warning"/g) || []).length, 5);
  const sixthRow = elements['calc-table'].innerHTML.match(/<tr><td>\+6<\/td>(.*?)<\/tr>/)[1];
  assert.doesNotMatch(sixthRow, /rate-warning/);
  assert.doesNotMatch(elements['calc-table'].innerHTML, /aria-invalid="true"/);
  assert.equal(elements['calc-rate-error'].textContent, '');

  State.config.rates.fill(row(70, 0));
  validateRatesTable();
  renderCalcTable();
  assert.doesNotMatch(elements['calc-table'].innerHTML, /rate-warning/);
  const vanish = rows[0].fields.find(field => field.dataset.rate === 'destroy');
  assert.equal(vanish.classes['rate-warning'], false);
  assert.equal(vanish.title, '');

  State.config.modifiers.lucky.destroy = 1;
  elements['calc-col-0'].checked = false;
  elements['calc-col-1'].checked = true;
  renderCalcTable();
  assert.equal((elements['calc-table'].innerHTML.match(/class="rate-warning"/g) || []).length, 5);
  assert.equal(elements['calc-rate-error'].textContent, '');
});

test('column display options preserve cumulative bonuses, calculated values, and game state', () => {
  const elements = {
    'calc-table': {}, 'calc-filters': { children: [1] }, 'calc-rate-error': {},
    'calc-show-red': { checked: true }
  };
  for (let i = 0; i < 5; i++) elements[`calc-col-${i}`] = { checked: i === 3 };
  const { State, renderCalcTable, computeChances } = game(elements);
  State.config.rates.fill(row(70, 20, 7));
  const stateBefore = JSON.stringify(State);
  const chances = computeChances(0, { lucky: 1, avatar: true, premium: true });
  const values = () => {
    const firstRow = elements['calc-table'].innerHTML.match(/<tr><td>\+1<\/td>(.*?)<\/tr>/)[1];
    return [...firstRow.matchAll(/>([^<>]*)<\/td>/g)].map(match => Number(match[1]));
  };
  renderCalcTable();
  const withRed = elements['calc-table'].innerHTML;
  assert.match(withRed, /title="Assumes: Lucky Powder \+ Lucky Stone \+ Avatar \+ Premium\.">Premium<\/th>/);
  assert.deepEqual(values(), [chances.success, chances.fail, chances.destroy, 7]);
  elements['calc-show-red'].checked = false;
  renderCalcTable();
  assert.deepEqual(values(), [chances.success, chances.fail, chances.destroy]);
  assert.doesNotMatch(elements['calc-table'].innerHTML, /<th>Red<\/th>/);
  elements['calc-show-red'].checked = true;
  renderCalcTable();
  assert.equal(elements['calc-table'].innerHTML, withRed);
  assert.equal(JSON.stringify(State), stateBefore);
});
