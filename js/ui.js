/* DOM rendering and event wiring. */

const $ = id => document.getElementById(id);

const UIState = { invPage: 0, stoPage: 0 };
let cancelManualProgress;
let cancelAutoProgress;

function clearAutoProgress() {
  cancelAutoProgress?.();
  cancelAutoProgress = null;
}

function liveViewsPaused() {
  return Auto.running && State.config.fastAuto;
}

/* ---------------- tabs ---------------- */

function initTabs() {
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t === tab));
      document.querySelectorAll('.panel').forEach(p => {
        p.classList.toggle('active', p.id === 'tab-' + tab.dataset.tab);
      });
      if (tab.dataset.tab !== 'alchemy' && !Auto.running) {
        State.alchemy = { itemIndex: null, consumable: null, powder: false };
        $('alchemy-result').textContent = '';
        hideTooltip();
        renderAll();
        saveState();
      }
    });
  });
}

/* ---------------- tooltip ---------------- */

function slotTooltipHtml(slot) {
  const def = ITEM_TYPES[slot.type];
  const lines = [`<div class="tt-title">${def.label}${slot.type === 'item' ? ' +' + slot.level : ''}</div>`];

  if (slot.type === 'item') {
    lines.push(`<div class="tt-line">Enhancement: +${slot.level}</div>`);
    lines.push(slot.lucky
      ? `<div class="tt-line tt-good">Lucky: ${slot.lucky} / ${MAX_LUCKY}</div>`
      : '<div class="tt-line tt-muted">Lucky: none</div>');
    lines.push(slot.steady
      ? `<div class="tt-line tt-good">Steady: ${Number(slot.steady)} / ${MAX_STEADY}</div>`
      : '<div class="tt-line tt-muted">Steady: none</div>');
    lines.push(slot.degraded
      ? '<div class="tt-line tt-bad">Durability reduced</div>'
      : '<div class="tt-line tt-muted">Durability: normal</div>');
  } else {
    lines.push(`<div class="tt-line">Quantity: ${formatNumber(slot.qty)}</div>`);
    if (slot.type === 'lucky') lines.push(`<div class="tt-line tt-muted">Adds one lucky stack (max ${MAX_LUCKY})</div>`);
    if (slot.type === 'steady') lines.push(`<div class="tt-line tt-muted">Adds one steady stack (max ${MAX_STEADY})</div>`);
    if (slot.type === 'elixir') lines.push('<div class="tt-line tt-muted">Used with a lucky powder for an attempt</div>');
    if (slot.type === 'powder') lines.push('<div class="tt-line tt-muted">Used together with an elixir</div>');
  }

  return lines.join('');
}

function attachTooltip(el, html) {
  const tip = $('tooltip');
  el.addEventListener('mouseenter', () => {
    tip.innerHTML = html;
    tip.style.display = 'block';
  });
  el.addEventListener('mousemove', event => {
    tip.style.left = Math.min(event.clientX + 16, window.innerWidth - tip.offsetWidth - 8) + 'px';
    tip.style.top = Math.min(event.clientY + 16, window.innerHeight - tip.offsetHeight - 8) + 'px';
  });
  el.addEventListener('mouseleave', () => { tip.style.display = 'none'; });
}

function hideTooltip() {
  $('tooltip').style.display = 'none';
}

/* ---------------- slots ---------------- */

function fillSlotElement(el, slot) {
  const def = ITEM_TYPES[slot.type];
  el.classList.add('filled');
  if (slot.degraded) el.classList.add('degraded');

  const icon = document.createElement('img');
  icon.className = 'icon';
  icon.src = def.icon;
  icon.alt = def.label;
  el.appendChild(icon);

  if (slot.type === 'item') {
    const lvl = document.createElement('div');
    lvl.className = 'lvl';
    lvl.textContent = '+' + slot.level;
    el.appendChild(lvl);

    const marks = document.createElement('div');
    marks.className = 'marks';
    if (slot.lucky) marks.innerHTML += `<span class="mark-lucky">L${slot.lucky}</span>`;
    if (slot.steady) marks.innerHTML += `<span class="mark-steady">S${Number(slot.steady)}</span>`;
    if (marks.innerHTML) el.appendChild(marks);
  }

  if (slot.qty > 1) {
    const qty = document.createElement('div');
    qty.className = 'qty';
    qty.textContent = formatNumber(slot.qty);
    el.appendChild(qty);
  }

  attachTooltip(el, slotTooltipHtml(slot));
}

function renderPager(pagerId, pages, current, onSelect) {
  const pager = $(pagerId);
  pager.innerHTML = '';
  for (let i = 0; i < pages; i++) {
    const btn = document.createElement('button');
    btn.textContent = 'Page ' + (i + 1);
    if (i === current) btn.classList.add('active');
    btn.addEventListener('click', () => {
      onSelect(i);
      hideTooltip();
      renderAll();
    });
    pager.appendChild(btn);
  }
}

function renderGrid(gridId, container, page, isSelected, onClick) {
  const grid = $(gridId);
  grid.innerHTML = '';
  grid.style.gridTemplateColumns = `repeat(${container.cols}, 54px)`;

  const size = container.cols * container.rows;
  const start = page * size;
  for (let i = start; i < start + size; i++) {
    const slot = container.slots[i];
    const el = document.createElement('div');
    el.className = 'slot';
    if (slot) {
      fillSlotElement(el, slot);
      if (isSelected && isSelected(i, slot)) el.classList.add('selected');
      el.addEventListener('click', () => onClick(i, slot));
    }
    grid.appendChild(el);
  }
}

/* ---------------- inventory / storage ---------------- */

function inventorySelection(index, slot) {
  const a = State.alchemy;
  if (slot.type === 'item') return a.itemIndex === index;
  if (slot.type === 'powder') return a.powder;
  return a.consumable === slot.type;
}

function onInventoryClick(index, slot) {
  if (Auto.running) return;
  const a = State.alchemy;
  if (slot.type === 'item') {
    const next = a.itemIndex === index ? null : index;
    State.alchemy = { itemIndex: next, consumable: null, powder: false };
  } else if (slot.type === 'powder') {
    if (STONE_TYPES.includes(a.consumable)) {
      const out = $('alchemy-result');
      out.className = 'result warn';
      out.textContent = 'A lucky powder can only be used together with an elixir.';
      return;
    }
    a.powder = !a.powder;
  } else {
    a.consumable = a.consumable === slot.type ? null : slot.type;
    if (a.consumable !== 'elixir') a.powder = false;
  }
  $('alchemy-result').textContent = '';
  renderAll();
  saveState();
}

function transferAmount() {
  return clamp(parseInt($('transfer-amount').value, 10) || 1, 1, STACK_MAX);
}

/** Moves up to the configured amount of a slot between the two containers. */
function transferSlot(from, to, slot) {
  if (Auto.running) return;
  const spec = specOf(slot);
  const moved = addItems(to, spec, Math.min(transferAmount(), slot.qty));
  if (moved > 0) {
    removeItems(from, spec, moved);
    const label = ITEM_TYPES[spec.type].label + (spec.type === 'item' ? ` +${spec.level}` : '');
    appendLog(`${to === State.storage ? 'Stored' : 'Withdrew'} ${formatNumber(moved)} x ${label}.`, 'info');
  }
  State.alchemy.itemIndex = null;
  hideTooltip();
  renderAll();
  saveState();
}

function renderInventory() {
  if (liveViewsPaused()) return;
  const pages = containerPages(State.inventory);
  UIState.invPage = clamp(UIState.invPage, 0, pages - 1);

  ['inv-pager', 'alchemy-inv-pager'].forEach(id => {
    renderPager(id, pages, UIState.invPage, p => { UIState.invPage = p; });
  });

  renderGrid('alchemy-inventory-grid', State.inventory, UIState.invPage, inventorySelection, onInventoryClick);
  renderGrid('inventory-grid', State.inventory, UIState.invPage, null, (index, slot) => {
    transferSlot(State.inventory, State.storage, slot);
  });

  const used = State.inventory.slots.filter(Boolean).length;
  const text = `(${used}/${State.inventory.slots.length} slots)`;
  $('inv-usage').textContent = text;
  $('alchemy-inv-usage').textContent = text;
}

function renderStorage() {
  if (liveViewsPaused()) return;
  const pages = containerPages(State.storage);
  UIState.stoPage = clamp(UIState.stoPage, 0, pages - 1);
  renderPager('sto-pager', pages, UIState.stoPage, p => { UIState.stoPage = p; });

  renderGrid('storage-grid', State.storage, UIState.stoPage, null, (index, slot) => {
    transferSlot(State.storage, State.inventory, slot);
  });

  const used = State.storage.slots.filter(Boolean).length;
  $('sto-usage').textContent = `(${used}/${State.storage.slots.length} slots)`;
}

/* ---------------- alchemy window ---------------- */

function alchemyItem() {
  return selectedItem();
}

function renderAlchemySlot(id, slot, placeholder) {
  const el = $(id);
  el.className = 'alchemy-slot';
  el.innerHTML = '';
  if (!slot) {
    el.textContent = placeholder;
    return;
  }
  fillSlotElement(el, slot);
}

function enhanceAvailability(rateError) {
  const item = alchemyItem();
  const a = State.alchemy;
  if (!item || cancelManualProgress || Auto.running) return { ok: false };
  if (rateError) return { ok: false, reason: rateError };

  if (a.consumable === 'lucky' || a.consumable === 'steady') {
    if (!canApplyStone(item, a.consumable)) {
      return {
        ok: false,
        reason: a.consumable === 'lucky'
          ? 'Lucky is already at the maximum.'
          : 'Steady is already at the maximum.'
      };
    }
    if (countType(State.inventory, a.consumable) < 1) return { ok: false, reason: 'No stones left.' };
    return { ok: true, mode: 'stone', type: a.consumable };
  }

  if (a.consumable === 'elixir') {
    if (item.level >= MAX_LEVEL) return { ok: false, reason: 'Maximum enhancement level reached.' };
    if (!a.powder) return { ok: false, reason: 'A lucky powder is required.' };
    if (missingAttemptMaterials(State.inventory).length) return { ok: false, reason: 'Missing elixir or powder.' };
    return { ok: true, mode: 'attempt' };
  }

  return { ok: false };
}

function formatRate(rate) {
  return Number.isFinite(rate) ? String(rate) : '-';
}

function renderAlchemy() {
  if (liveViewsPaused()) return;
  const item = alchemyItem();
  const a = State.alchemy;

  renderAlchemySlot('slot-item', item, 'Empty');

  const consumableSlot = a.consumable
    ? { type: a.consumable, level: 0, degraded: false, steady: 0, lucky: 0, qty: countType(State.inventory, a.consumable) }
    : null;
  renderAlchemySlot('slot-consumable', consumableSlot, 'Empty');

  const powderSlot = a.powder
    ? { type: 'powder', level: 0, degraded: false, steady: 0, lucky: 0, qty: countType(State.inventory, 'powder') }
    : null;
  renderAlchemySlot('slot-powder', powderSlot, 'Empty');

  $('alchemy-buffs').innerHTML = BUFFS.map(buff =>
    `<span class="buff-chip ${State.character[buff.key] ? 'on' : ''}">` +
    `<img src="${buff.icon}" alt="${buff.label}" /> ${buff.label}</span>`).join('');

  const preview = $('chance-preview');
  const { error: rateError, chances: c } = attemptRates(item, State.character);
  preview.classList.toggle('rate-error', !!rateError);
  if (rateError) {
    preview.textContent = rateError;
  } else if (c) {
    preview.innerHTML =
      `<span class="c-success">Success <b>${formatRate(c.success)}%</b></span>` +
      `<span class="c-fail">Failure (back to +0) <b>${formatRate(c.fail)}%</b></span>` +
      `<span class="c-destroy">Destruction <b>${formatRate(c.destroy)}%</b></span>` +
      `<span class="c-degrade">Durability reduced on failure <b>${formatRate(item.steady ? 0 : c.degrade)}%</b></span>` +
      `<span class="muted">attempting +${item.level + 1}</span>`;
  } else if (item) {
    preview.innerHTML = '<span class="muted">Maximum enhancement level reached.</span>';
  } else {
    preview.innerHTML = '<span class="muted">Select an item in the inventory to see the chances.</span>';
  }

  $('btn-enhance').disabled = !enhanceAvailability(rateError).ok;
}

function finishAttempt(item) {
  const out = $('alchemy-result');
  const result = performAttempt(State.inventory, item, State.character);
  if (!result || result.error) {
    out.className = 'result bad';
    out.textContent = result?.error || 'Missing materials.';
    return;
  }

  const from = `+${result.level}`;
  if (result.outcome === 'success') {
    out.className = 'result good';
    out.textContent = `Success! The item is now +${item.level}.`;
    appendLog(`${from} -> +${item.level} success.`, 'good');
  } else if (result.outcome === 'destroy') {
    out.className = 'result bad';
    out.textContent = 'The item was destroyed and vanished.';
    appendLog(`${from} DESTROYED - item vanished.`, 'bad');
    State.inventory.slots[State.alchemy.itemIndex] = null;
    State.alchemy.itemIndex = null;
  } else {
    out.className = 'result warn';
    out.textContent = 'Failed - the item dropped back to +0' +
      (result.absorbed ? ' and a steady stack was consumed.'
        : result.degraded ? ' and its durability was reduced.' : '.');
    appendLog(`${from} failed -> +0` +
      (result.absorbed ? ' (steady stack consumed)' : result.degraded ? ' (durability reduced)' : '') + '.',
      result.degraded ? 'bad' : 'warn');
  }

  const s = State.stats;
  if (!item.counted) {
    item.counted = true;
    s.itemsAttempted++;
  }
  recordAttempt(s, result.level, result);
  if (result.outcome === 'destroy') s.itemsDestroyed++;

  if (countType(State.inventory, 'elixir') < 1) State.alchemy.consumable = null;
  if (countType(State.inventory, 'powder') < 1) State.alchemy.powder = false;
}

function applySelectedStone(item, type) {
  const error = rateConfigurationError();
  if (error) {
    const out = $('alchemy-result');
    out.className = 'result bad';
    out.textContent = error;
    return;
  }
  applyStone(State.inventory, item, type);
  recordStoneUse(State.stats, type);
  const out = $('alchemy-result');
  out.className = 'result good';
  out.textContent = type === 'lucky'
    ? `Lucky stone applied - the item now has ${item.lucky} lucky stack(s).`
    : `Steady stone applied - the item now has ${Number(item.steady)} steady stack(s).`;
  appendLog(`+${item.level}: ${ITEM_TYPES[type].label} applied ` +
    `(lucky ${item.lucky || 0}, steady ${Number(item.steady) || 0}).`, 'info');
  if (countType(State.inventory, type) < 1) State.alchemy.consumable = null;
}

/** Runs the alchemy progress bar over `duration`, calling `done` when it is full. */
function animateProgress(duration, done) {
  const bar = $('alchemy-progress');
  const started = performance.now();
  bar.style.width = '0%';

  const tick = now => {
    const ratio = Math.min(1, (now - started) / duration);
    bar.style.width = (ratio * 100).toFixed(1) + '%';
    if (ratio < 1) {
      frame = requestAnimationFrame(tick);
      return;
    }
    bar.style.width = '0%';
    if (done) done();
  };
  let frame = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(frame);
    bar.style.width = '0%';
  };
}

/** Runs the progress bar for a manual action and then resolves it. */
function runWithProgress(done) {
  cancelManualProgress = animateProgress(Math.max(1, State.config.speedMs), () => {
    cancelManualProgress = null;
    done();
    hideTooltip();
    renderAll();
    saveState();
  });
  renderAlchemy();
  renderAutoStatus();
}

function enhance() {
  const availability = enhanceAvailability(attemptRates(alchemyItem(), State.character).error);
  if (!availability.ok) return;
  const item = alchemyItem();

  if (availability.mode === 'stone') {
    runWithProgress(() => applySelectedStone(item, availability.type));
    return;
  }

  runWithProgress(() => finishAttempt(item));
}

/* ---------------- character ---------------- */

function renderCharacter() {
  const list = $('buff-list');
  list.innerHTML = '';
  BUFFS.forEach(buff => {
    const active = !!State.character[buff.key];
    const card = document.createElement('div');
    card.className = 'buff-card' + (active ? ' on' : '');
    card.innerHTML = `<img src="${buff.icon}" alt="${buff.label}" />` +
      `<div><div class="name">${buff.label}</div><div class="state">${active ? 'Active' : 'Inactive'}</div></div>`;
    card.addEventListener('click', () => {
      State.character[buff.key] = !State.character[buff.key];
      renderAll();
      saveState();
    });
    list.appendChild(card);
  });
}

/* ---------------- rates ---------------- */

function validateRatesTable() {
  const rows = $('rates-table').tBodies[0].rows;
  let previous;
  State.config.rates.forEach((row, i) => {
    const chances = baseChances(row);
    const errors = rateErrors(chances, previous);
    const warnings = rateWarnings(i, chances);
    const tr = rows[i];
    tr.classList.toggle('invalid-rates', Object.keys(errors).length > 0);
    for (const el of tr.querySelectorAll('[data-rate]')) {
      const key = el.dataset.rate;
      const message = errors[key] || '';
      el.title = message || warnings[key] || '';
      el.classList.toggle('rate-warning', !message && !!warnings[key]);
      el.setAttribute('aria-invalid', String(!!message));
      if (key === 'fail') el.textContent = formatRate(chances.fail);
      else el.setCustomValidity(message);
    }
    previous = chances;
  });
}

function renderRatesTable() {
  const table = $('rates-table');
  table.innerHTML =
    '<thead><tr><th>Attempted level</th><th>Success %</th><th>Vanish %</th>' +
    '<th>Reset % (derived)</th><th>Durability reduced %</th></tr></thead>';
  const body = document.createElement('tbody');

  State.config.rates.forEach((row, i) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>+${i + 1}</td>`;

    const makeCell = key => {
      const td = document.createElement('td');
      const input = document.createElement('input');
      input.type = 'number';
      input.min = '0';
      input.max = '100';
      input.required = true;
      input.step = 'any';
      input.dataset.rate = key;
      input.setAttribute('aria-label', `+${i + 1} ${RATE_LABELS[key]} %`);
      input.value = row[key] ?? '';
      input.addEventListener('input', () => {
        row[key] = input.value === '' ? '' : input.valueAsNumber;
        validateRatesTable();
        renderCalcTable();
        renderAlchemy();
        renderAutoStatus();
        saveState();
      });
      td.appendChild(input);
      return td;
    };

    tr.appendChild(makeCell('success'));
    tr.appendChild(makeCell('destroy'));
    const resetCell = document.createElement('td');
    resetCell.className = 'derived';
    resetCell.dataset.rate = 'fail';
    tr.appendChild(resetCell);
    tr.appendChild(makeCell('degrade'));
    body.appendChild(tr);
  });

  table.appendChild(body);
  validateRatesTable();
}

function renderModifiersTable() {
  const table = $('modifiers-table');
  table.innerHTML =
    '<thead><tr><th>Modifier</th><th>Success %</th><th>Destruction %</th>' +
    '<th>Durability reduced %</th></tr></thead>';
  const body = document.createElement('tbody');

  MODIFIER_KEYS.forEach(key => {
    const mod = State.config.modifiers[key];
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${MODIFIER_LABELS[key]}</td>`;
    ['success', 'destroy', 'degrade'].forEach(field => {
      const td = document.createElement('td');
      const input = document.createElement('input');
      input.type = 'number';
      input.min = '-100';
      input.max = '100';
      input.step = 'any';
      input.required = true;
      input.value = mod[field];
      input.addEventListener('input', () => {
        mod[field] = input.value === '' ? '' : input.valueAsNumber;
        renderCalcTable();
        renderAlchemy();
        renderAutoStatus();
        saveState();
      });
      td.appendChild(input);
      tr.appendChild(td);
    });
    body.appendChild(tr);
  });

  table.appendChild(body);
}

/** Cumulative sections: every entry also applies everything before it. */
const CALC_STEPS = [
  { label: 'Lucky Powder', key: null },
  { label: 'Lucky Stone', key: 'lucky' },
  { label: 'Avatar', key: 'avatar' },
  { label: 'Premium', key: 'premium' },
  { label: 'Job Suit', key: 'jobsuit' }
];

function renderCalcFilters() {
  const box = $('calc-filters');
  if (box.children.length) return;
  CALC_STEPS.forEach((step, i) => {
    const label = document.createElement('label');
    label.className = 'check';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.id = 'calc-col-' + i;
    input.checked = true;
    input.title = `Show or hide ${step.label} columns without changing the bonuses in later sections.`;
    input.addEventListener('change', renderCalcTable);
    label.appendChild(input);
    label.appendChild(document.createTextNode(' ' + step.label));
    box.appendChild(label);
  });
}

function renderCalcTable() {
  const table = $('calc-table');
  renderCalcFilters();
  const configurationError = rateConfigurationError();
  $('calc-rate-error').textContent = configurationError;

  const showRed = $('calc-show-red').checked;

  const ctx = { lucky: 0, steady: 0, avatar: false, premium: false, jobsuit: false };
  const combos = [];
  CALC_STEPS.forEach((step, i) => {
    if (step.key) ctx[step.key] = true;
    const toggle = $('calc-col-' + i);
    if (!toggle || toggle.checked) {
      combos.push({
        label: step.label,
        assumptions: CALC_STEPS.slice(0, i + 1).map(step => step.label).join(' + '),
        ctx: Object.assign({}, ctx)
      });
    }
  });

  if (!combos.length) {
    table.innerHTML = '<tbody><tr><td class="muted">No sections selected.</td></tr></tbody>';
    return;
  }

  const head =
    '<thead><tr><th rowspan="2">Attempted level</th>' +
    combos.map(c => `<th colspan="${showRed ? 4 : 3}" title="Assumes: ${c.assumptions}.">${c.label}</th>`).join('') +
    '</tr><tr>' +
    combos.map(() => '<th>Suc</th><th>Fail</th><th>Des</th>' + (showRed ? '<th>Red</th>' : '')).join('') +
    '</tr></thead>';

  const rows = State.config.rates.map((row, level) => {
    const cells = combos.map(combo => {
      const { chances: c, capped } = computeRates(level, combo.ctx);
      const errors = rateErrors(c);
      const warnings = rateWarnings(level, c);
      const fields = ['success', 'fail', 'destroy', 'degrade'].filter(key =>
        key !== 'degrade' || showRed);
      const cells = fields.map(key => {
        const classes = key === 'fail' ? ['derived'] : [];
        const notes = [];
        if (key in capped) {
          classes.push('rate-capped');
          notes.push(`${RATE_LABELS[key]} capped from ${formatRate(capped[key])}% to ${formatRate(c[key])}%. This capped rate is used during enhancement.`);
        }
        if (errors[key]) {
          classes.push('invalid-rates', 'rate-error');
          notes.push(errors[key]);
        } else if (warnings[key]) {
          classes.push('rate-warning');
          notes.push(warnings[key]);
        }
        return `<td class="${classes.join(' ')}" aria-invalid="${!!errors[key]}" title="${notes.join(' ')}">${formatRate(c[key])}</td>`;
      }).join('');
      return cells;
    }).join('');
    return `<tr><td>+${level + 1}</td>${cells}</tr>`;
  }).join('');

  table.innerHTML = head + '<tbody>' + rows + '</tbody>';
}

/* ---------------- statistics ---------------- */

function renderStats() {
  const s = State.stats;
  const elapsed = statsElapsedSeconds(s);
  const perItem = s.itemsAttempted ? s.attempts / s.itemsAttempted : 0;

  const groups = [
    ['Session', [
      ['Elapsed', elapsed >= 60 ? `${Math.floor(elapsed / 60)}m ${Math.floor(elapsed % 60)}s` : `${elapsed.toFixed(0)}s`],
      ['Attempts', formatNumber(s.attempts)],
      ['Highest level reached', '+' + s.bestLevel]
    ]],
    ['Outcomes', [
      ['Successes', formatNumber(s.successes)],
      ['Failures', formatNumber(s.failures)],
      ['Destructions', formatNumber(s.destructions)],
      ['Durability reduced', formatNumber(s.degradations)]
    ]],
    ['Items', [
      ['Total items', formatNumber(s.totalItems)],
      ['Items destroyed', formatNumber(s.itemsDestroyed)],
      ['Items at target', formatNumber(s.itemsReachedTarget)],
      ['Avg elixirs per item', perItem.toFixed(1)]
    ]],
    ['Materials', [
      ['Elixirs consumed', formatNumber(s.elixirsUsed)],
      ['Lucky stones consumed', formatNumber(s.luckyUsed)],
      ['Steady stones consumed', formatNumber(s.steadyUsed)]
    ]]
  ];

  $('stats-block').innerHTML = groups.map(([title, rows]) =>
    `<div class="stat-group"><h4>${title}</h4>` +
    rows.map(([label, value]) => `<div class="stat"><span>${label}</span><span>${value}</span></div>`).join('') +
    '</div>').join('');

  const levels = Object.keys(s.levels).map(Number).sort((a, b) => a - b);
  const table = $('stats-levels');
  if (!levels.length) {
    table.innerHTML = '<tbody><tr><td class="muted">No attempts yet.</td></tr></tbody>';
    return;
  }

  const pct = (count, total) => (total ? (count / total) * 100 : 0).toFixed(1) + '%';
  table.innerHTML =
    '<thead><tr><th>Attempted level</th><th>Attempts</th><th>Success</th><th>Fail</th><th>Destroyed</th>' +
    '<th>Red</th><th>Red prevention</th><th>Success Rate</th><th>Failure Rate</th>' +
    '<th>Destruction Rate</th>' +
    '<th title="Percentage of failures that reduced durability.">Red Rate</th>' +
    '<th title="Percentage of failures where Steady prevented durability loss.">Red Prevention Rate</th></tr></thead><tbody>' +
    levels.map(level => {
      const b = s.levels[level];
      return `<tr><td>+${level + 1}</td><td>${formatNumber(b.attempts)}</td>` +
        `<td>${formatNumber(b.successes)}</td><td>${formatNumber(b.failures)}</td>` +
        `<td>${formatNumber(b.destructions)}</td><td>${formatNumber(b.degradations)}</td>` +
        `<td>${formatNumber(b.absorbed)}</td><td>${pct(b.successes, b.attempts)}</td>` +
        `<td>${pct(b.failures, b.attempts)}</td><td>${pct(b.destructions, b.attempts)}</td>` +
        `<td>${pct(b.degradations, b.failures)}</td><td>${pct(b.absorbed, b.failures)}</td></tr>`;
    }).join('') + '</tbody>';
}

/* ---------------- auto ---------------- */

function renderAutoStoneTiming() {
  for (const stone of STONE_TYPES) {
    $(`auto-${stone}-timing`).textContent = describeAutoStoneTiming(stone);
  }
}

function bindAutoInputs() {
  const map = {
    'auto-target': ['target', 'int'],
    'auto-item-limit': ['itemLimit', 'int'],
    'auto-lucky-from': ['luckyFrom', 'int'],
    'auto-lucky-stacks': ['luckyStacks', 'int'],
    'auto-steady-from': ['steadyFrom', 'int'],
    'auto-steady-stacks': ['steadyStacks', 'int'],
    'auto-refill-amount': ['refillAmount', 'int'],
    'auto-refill-items': ['refillItems', 'int'],
    'auto-action-delay': ['actionDelayMs', 'int'],
    'auto-store': ['autoStore', 'bool'],
    'auto-refill': ['refill', 'bool']
  };

  Object.entries(map).forEach(([id, [key, kind]]) => {
    const el = $(id);
    if (kind === 'bool') el.checked = !!State.auto[key];
    else el.value = State.auto[key];

    el.onchange = () => {
      if (kind === 'bool') {
        State.auto[key] = el.checked;
      } else {
        const min = parseFloat(el.min);
        const max = parseFloat(el.max);
        const value = clamp(parseInt(el.value, 10) || 0, isNaN(min) ? 0 : min, isNaN(max) ? 1e9 : max);
        State.auto[key] = value;
        el.value = value;
      }
      saveState();
      renderAutoStoneTiming();
      if (key === 'itemLimit') renderAutoStatus();
    };
  });
  renderAutoStoneTiming();
}

function renderAutoStatus() {
  const error = rateConfigurationError();
  const limitReason = autoItemLimitReason();
  $('btn-auto-start').disabled = !!cancelManualProgress || Auto.running || !!error || !!limitReason;
  $('btn-auto-stop').disabled = !Auto.running;
  const status = $('auto-status');
  if (error) {
    status.className = 'result bad';
    status.textContent = error;
  } else if (limitReason) {
    status.className = 'result warn';
    status.textContent = limitReason;
  } else if (Auto.running) {
    const item = selectedItem();
    status.className = 'result good';
    status.textContent = State.config.fastAuto ? 'Running in fast mode.' : item
      ? `Running - working on an item at +${item.level}` +
        `${item.lucky ? ` (lucky ${item.lucky})` : ''}` +
        `${item.steady ? ` (steady ${Number(item.steady)})` : ''}` +
        `${item.degraded ? ' (durability reduced)' : ''}.`
      : 'Running...';
    if (State.auto.itemLimit) {
      status.textContent += ` Completed items: ${formatNumber(State.stats.itemsDestroyed + State.stats.itemsReachedTarget)} / ${formatNumber(State.auto.itemLimit)}.`;
    }
  } else {
    status.className = 'result warn';
    status.textContent = Auto.stopReason || 'Idle.';
  }
}

function logLineElement(entry) {
  const line = document.createElement('div');
  line.className = entry.kind || 'info';
  line.textContent = `[${entry.time}] ${entry.message}`;
  return line;
}

function appendLog(message, kind) {
  const entry = { time: new Date().toLocaleTimeString('en-GB'), message, kind: kind || 'info' };
  State.log.push(entry);
  while (State.log.length > MAX_LOG_LINES) State.log.shift();

  const log = $('game-log');
  log.appendChild(logLineElement(entry));
  while (log.children.length > MAX_LOG_LINES) log.removeChild(log.firstChild);
  log.scrollTop = log.scrollHeight;
}

function renderLog() {
  const log = $('game-log');
  log.innerHTML = '';
  State.log.forEach(entry => log.appendChild(logLineElement(entry)));
  log.scrollTop = log.scrollHeight;
}

function clearLog() {
  State.log = [];
  renderLog();
}

/* ---------------- settings ---------------- */

function renderSettings() {
  $('set-inv-pages').value = State.config.inventoryPages;
  $('set-sto-pages').value = State.config.storagePages;
  $('set-speed').value = State.config.speedMs;
  $('set-fast-auto').checked = State.config.fastAuto;
}

function applySettings() {
  State.config.inventoryPages = clamp(parseInt($('set-inv-pages').value, 10) || 3, 1, 10);
  State.config.storagePages = clamp(parseInt($('set-sto-pages').value, 10) || 5, 1, 20);
  State.config.speedMs = clamp(parseInt($('set-speed').value, 10) || 5500, 1, 60000);
  resizeContainer(State.inventory, State.config.inventoryPages);
  resizeContainer(State.storage, State.config.storagePages);
  State.alchemy.itemIndex = null;
  renderSettings();
  renderAll();
  saveState();
}

/* ---------------- global render ---------------- */

function renderAll() {
  renderInventory();
  renderStorage();
  renderAlchemy();
  renderCharacter();
  renderStats();
  renderAutoStatus();
}

function renderGame() {
  bindAutoInputs();
  renderRatesTable();
  renderModifiersTable();
  renderCalcTable();
  renderSettings();
  renderLog();
  renderAll();
}

function resetEverything() {
  if (!confirm('Reset everything? This cannot be undone.\n\n' +
    'This stops alchemy, empties inventory and storage, clears statistics, logs and the local save, ' +
    'and restores default rates, buffs and settings.')) return;

  cancelAuto();
  clearAutoProgress();
  cancelManualProgress?.();
  cancelManualProgress = null;
  resetState();
  statsResume(State.stats);

  UIState.invPage = UIState.stoPage = 0;
  hideTooltip();
  $('alchemy-result').textContent = '';
  $('add-result').textContent = '';
  $('save-data').value = '';
  document.querySelectorAll('#tab-inventory input').forEach(input => {
    if (input.type === 'checkbox') input.checked = input.defaultChecked;
    else input.value = input.defaultValue;
  });
  document.querySelectorAll('#tab-inventory select').forEach(select => { select.selectedIndex = 0; });
  $('calc-filters').replaceChildren();
  $('calc-show-red').checked = $('calc-show-red').defaultChecked;
  renderGame();
  if (!clearSavedState()) alert('The simulator was reset, but the local save could not be removed.');
}

/* ---------------- wiring ---------------- */

function initEvents() {
  $('btn-enhance').addEventListener('click', enhance);

  $('btn-clear-alchemy').addEventListener('click', () => {
    if (Auto.running) return;
    State.alchemy = { itemIndex: null, consumable: null, powder: false };
    $('alchemy-result').textContent = '';
    renderAll();
    saveState();
  });

  $('btn-reset-stats').addEventListener('click', () => {
    State.stats = emptyStats();
    statsResume(State.stats);
    State.stats.totalItems = countType(State.inventory, 'item');
    const item = alchemyItem();
    if (item) item.counted = false;
    renderStats();
    renderAutoStatus();
    saveState();
  });

  $('btn-store-all-gear').addEventListener('click', () => {
    if (Auto.running) return;
    storeAllGear();
    State.alchemy.itemIndex = null;
    renderAll();
    saveState();
  });

  $('btn-store-all').addEventListener('click', () => {
    if (Auto.running) return;
    State.inventory.slots.forEach((slot, i) => {
      if (!slot) return;
      const moved = addItems(State.storage, specOf(slot), slot.qty);
      if (moved >= slot.qty) State.inventory.slots[i] = null;
      else slot.qty -= moved;
    });
    State.alchemy = { itemIndex: null, consumable: null, powder: false };
    renderAll();
    saveState();
  });

  $('btn-clear-inventory').addEventListener('click', () => {
    if (Auto.running) return;
    if (!confirm('Delete everything in the inventory?')) return;
    State.inventory.slots.fill(null);
    State.alchemy = { itemIndex: null, consumable: null, powder: false };
    renderAll();
    saveState();
  });

  $('btn-clear-storage').addEventListener('click', () => {
    if (!confirm('Delete everything in the storage?')) return;
    State.storage.slots.fill(null);
    renderAll();
    saveState();
  });

  $('btn-add-items').addEventListener('click', () => {
    const type = $('add-type').value;
    const qty = clamp(parseInt($('add-qty').value, 10) || 1, 1, STACK_MAX);
    const spec = makeSpec(
      type,
      parseInt($('add-level').value, 10) || 0,
      $('add-degraded').checked,
      parseInt($('add-steady').value, 10) || 0,
      parseInt($('add-lucky').value, 10) || 0
    );
    const target = $('add-dest').value === 'storage' ? State.storage : State.inventory;
    const added = addItems(target, spec, qty);
    if (type === 'item' && target === State.inventory) State.stats.totalItems += added;
    const out = $('add-result');
    out.className = 'result ' + (added === qty ? 'good' : 'warn');
    out.textContent = added === qty
      ? `Added ${formatNumber(added)} x ${ITEM_TYPES[type].label}.`
      : `Only ${formatNumber(added)} of ${formatNumber(qty)} fit - not enough free slots.`;
    renderAll();
    saveState();
  });

  $('btn-reset-rates').addEventListener('click', () => {
    State.config.rates = defaultRates();
    State.config.modifiers = defaultModifiers();
    renderRatesTable();
    renderModifiersTable();
    renderCalcTable();
    renderAlchemy();
    renderAutoStatus();
    saveState();
  });

  $('calc-show-red').addEventListener('change', renderCalcTable);

  $('btn-auto-start').addEventListener('click', startAuto);
  $('btn-auto-stop').addEventListener('click', () => stopAuto('Stopped manually.', 'warn'));
  $('btn-clear-log').addEventListener('click', () => {
    clearLog();
    saveState();
  });

  $('btn-save-settings').addEventListener('click', applySettings);
  $('set-fast-auto').addEventListener('change', event => {
    clearAutoProgress();
    setFastAuto(event.target.checked);
    renderAll();
    saveState();
  });

  $('btn-export').addEventListener('click', () => {
    $('save-data').value = JSON.stringify(serialize(), null, 2);
  });

  $('btn-import').addEventListener('click', () => {
    if (!applySaveText($('save-data').value)) {
      alert('Invalid save data. Only the current save format is supported.');
      return;
    }
    renderGame();
    saveState();
  });

  $('btn-reset-all').addEventListener('click', resetEverything);

  window.addEventListener('beforeunload', saveState);
}

document.addEventListener('DOMContentLoaded', () => {
  loadState();
  statsResume(State.stats);
  initTabs();
  initEvents();

  Auto.onUpdate = () => {
    if (!Auto.running) clearAutoProgress();
    renderInventory();
    renderStorage();
    renderAlchemy();
    renderStats();
    renderAutoStatus();
  };
  Auto.onLog = appendLog;
  Auto.onProgress = duration => {
    clearAutoProgress();
    cancelAutoProgress = animateProgress(duration);
  };

  renderGame();
  setInterval(() => { if (!liveViewsPaused()) renderStats(); }, 1000);
});
