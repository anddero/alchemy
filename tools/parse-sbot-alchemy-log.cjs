#!/usr/bin/env node
'use strict';

// Turns an SBot AutoAlchemy log into a CSV table with one row per action:
//   Current plus | Action (Elixir, Lucky, Steady) | Outcome (Success, Fail, Vanish) | New plus | Steady consumed
//
// Usage: node tools/parse-sbot-alchemy-log.cjs [rawlog.txt] [-o alchemy-table.csv]
//
// Next to the table it writes a summary (alchemy-table-summary.csv): every distinct table row once, with a
// Count column telling how often it occurs.
//
// Rules applied to the log:
// - "Alchemy success! Plus: N" is an Elixir success: current N-1, new N (the line may or may not carry the
//   "AutoAlchemy:" prefix, e.g. after a timeout retry).
// - "Alchemy failed! Plus: 0" is an Elixir fail: new plus 0.
// - "Alchemy failed, item got destroyed!" is an Elixir vanish: the item is gone, new plus is empty.
// - "<Lucky|Steady> changed from 0 to 1" is a Lucky/Steady action. It never changes the plus.
// - "<Lucky|Steady> changed from 1 to 0" is the stone being consumed by an Elixir attempt, not an action.
//   Such a Steady line, logged right before the attempt's outcome, makes "Steady consumed" Yes for that
//   Elixir row. It is No for every other row, including Lucky and Steady actions.
// - "Now processing item ..." starts a new item whose plus is unknown until the log reveals it.
// A plus that the log cannot reveal stays empty: Lucky/Steady rows are back-filled once the first Elixir
// success of the item shows its plus, but an item whose first Elixir attempt fails or vanishes keeps empty
// current plus for that attempt and for the Lucky/Steady rows before it.

const fs = require('node:fs');
const path = require('node:path');

const TIMESTAMP = /^\[\d{2}:\d{2}:\d{2}\]\s?(.*)$/;
const PREFIX = String.raw`^\*\s*(?:AutoAlchemy:\s*)?`;
const ELIXIR_SUCCESS = new RegExp(`${PREFIX}Alchemy success! Plus: (\\d+)\\s*$`);
const ELIXIR_FAIL = new RegExp(`${PREFIX}Alchemy failed! Plus: (\\d+)\\s*$`);
const ELIXIR_VANISH = new RegExp(`${PREFIX}Alchemy failed, item got destroyed!\\s*$`);
const STONE_CHANGE = new RegExp(`${PREFIX}Alchemy success\\. "(Lucky|Steady)" changed from (\\d+) to (\\d+)\\s*$`);
const ITEM_START = /^\*\s*AutoAlchemy \(Mass Plus\): Now processing item ".*" at inventory position \d+\s*$/;

// Alchemy-related lines that carry no action of their own.
const IGNORED = [
  /^\*\s*AutoAlchemy: Starting AutoAlchemy(?:, Goal: \+\d+)?\.?\s*$/,
  /^\*\s*AutoAlchemy: (?:Stopping AutoAlchemy|No lucky powders left\. Stopping AutoAlchemy)\.\s*$/,
  /^\*\s*AutoAlchemy: No item selected or found anymore, stopping AutoAlchemy\.\s*$/,
  /^\*\s*AutoAlchemy: Congrats! Goal \(\+\d+\) reached\.\s*$/,
  /^\*\s*AutoAlchemy: No (?:Lucky|Steady) on item and curPlus >= \d+\. Adding (?:Lucky|Steady) now as specified\.\s*$/,
  /^\*\s*AutoAlchemy: Timeout triggered\. Retrying now\.\s*$/,
  /^\*\s*AutoAlchemy: Item vanished\.\s*$/
];
const ALCHEMY_RELATED = /alchemy|\bplus\b|curPlus|"(?:Lucky|Steady)"/i;

function parseLog(text) {
  const rows = [];
  const anomalies = [];
  const unrecognized = [];
  let item = null;
  let itemCount = 0;
  let consumed = [];

  const flag = (lineNo, message) => anomalies.push({ line: lineNo, message });
  const flushStoneConsumption = lineNo => {
    if (consumed.length > 0) flag(lineNo, 'Lucky/Steady consumed without a following Elixir outcome');
    consumed = [];
  };
  const startItem = () => {
    flushStoneConsumption(0);
    itemCount++;
    item = { id: itemCount, plus: null, destroyed: false, pendingStones: [] };
  };
  const currentItem = lineNo => {
    if (!item) {
      flag(lineNo, 'Action before any "Now processing item" line; using an implicit item');
      startItem();
    } else if (item.destroyed) {
      flag(lineNo, `Action on item #${item.id} after it vanished`);
    }
    return item;
  };
  const addRow = (action, outcome, current, next, steadyConsumed = false) => {
    const row = { current, action, outcome, next, steadyConsumed };
    rows.push(row);
    return row;
  };
  const addAttempt = (outcome, current, next) => {
    addRow('Elixir', outcome, current, next, consumed.includes('Steady'));
    consumed = [];
  };

  text.replace(/^\uFEFF/, '').split(/\r?\n/).forEach((raw, index) => {
    const lineNo = index + 1;
    const stamped = TIMESTAMP.exec(raw);
    if (!stamped) {
      if (ALCHEMY_RELATED.test(raw)) unrecognized.push({ line: lineNo, text: raw });
      return;
    }
    const body = stamped[1];
    let m;

    if (ITEM_START.test(body)) {
      startItem();
    } else if ((m = ELIXIR_SUCCESS.exec(body))) {
      const it = currentItem(lineNo);
      const next = Number(m[1]);
      const current = next - 1;
      if (it.plus !== null && it.plus !== current) {
        flag(lineNo, `Success to +${next} but the item was tracked at +${it.plus}`);
      }
      // Lucky/Steady rows seen before this success did not change the plus, so they were at +current.
      for (const row of it.pendingStones) {
        row.current = current;
        row.next = current;
      }
      it.pendingStones = [];
      addAttempt('Success', current, next);
      it.plus = next;
    } else if ((m = ELIXIR_FAIL.exec(body))) {
      const it = currentItem(lineNo);
      const next = Number(m[1]);
      if (next !== 0) flag(lineNo, `Fail reported Plus: ${next} instead of 0`);
      it.pendingStones = [];
      addAttempt('Fail', it.plus, next);
      it.plus = next;
    } else if (ELIXIR_VANISH.test(body)) {
      const it = currentItem(lineNo);
      it.pendingStones = [];
      addAttempt('Vanish', it.plus, null);
      it.destroyed = true;
    } else if ((m = STONE_CHANGE.exec(body))) {
      const from = Number(m[2]);
      const to = Number(m[3]);
      if (to > from) {
        flushStoneConsumption(lineNo);
        const it = currentItem(lineNo);
        const row = addRow(m[1], '', it.plus, it.plus);
        if (it.plus === null) it.pendingStones.push(row);
      } else if (to < from) {
        consumed.push(m[1]);
      } else {
        flag(lineNo, `${m[1]} "changed" from ${from} to ${to}`);
      }
    } else if (ALCHEMY_RELATED.test(body) && !IGNORED.some(pattern => pattern.test(body))) {
      unrecognized.push({ line: lineNo, text: raw });
    }
  });
  flushStoneConsumption(0);
  return { rows, anomalies, unrecognized, itemCount };
}

// Cross-checks the table against plain substring counts of the raw log, which do not share any of the
// parser's regular expressions, so a line the parser silently skipped shows up as a mismatch.
function verifyLog(text, result) {
  const lines = text.split(/\r?\n/);
  const count = needle => lines.filter(line => line.includes(needle)).length;
  const rowCount = (action, outcome) =>
    result.rows.filter(row => row.action === action && row.outcome === outcome).length;
  const checks = [
    ['Elixir Success', count('Alchemy success! Plus:'), rowCount('Elixir', 'Success')],
    ['Elixir Fail', count('Alchemy failed! Plus:'), rowCount('Elixir', 'Fail')],
    ['Elixir Vanish (destroyed)', count('Alchemy failed, item got destroyed!'), rowCount('Elixir', 'Vanish')],
    ['Elixir Vanish (Item vanished.)', count('Item vanished.'), rowCount('Elixir', 'Vanish')],
    ['Lucky added', count('"Lucky" changed from 0 to 1'), rowCount('Lucky', '')],
    ['Steady added', count('"Steady" changed from 0 to 1'), rowCount('Steady', '')],
    ['Steady consumed', count('"Steady" changed from 1 to 0'), result.rows.filter(row => row.steadyConsumed).length],
    ['Items started', count('Now processing item'), result.itemCount]
  ].map(([name, inLog, inTable]) => ({ name, inLog, inTable, ok: inLog === inTable }));

  const attempts = rowCount('Elixir', 'Success') + rowCount('Elixir', 'Fail') + rowCount('Elixir', 'Vanish');
  return {
    checks,
    ok: checks.every(check => check.ok) && result.anomalies.length === 0 && result.unrecognized.length === 0,
    attempts,
    stonesConsumed: count('"Lucky" changed from 1 to 0') + count('"Steady" changed from 1 to 0'),
    hintsWithoutStone: count('Adding Lucky now') + count('Adding Steady now') - rowCount('Lucky', '') - rowCount('Steady', ''),
    unknownCurrent: result.rows.filter(row => row.current === null).length
  };
}

const HEADER = 'Current plus,Action,Outcome,New plus,Steady consumed';

const toCsvLine = row =>
  [row.current ?? '', row.action, row.outcome, row.next ?? '', row.steadyConsumed ? 'Yes' : 'No'].join(',');

function formatCsv(rows) {
  return `${[HEADER, ...rows.map(toCsvLine)].join('\n')}\n`;
}

// Distinct table rows with the number of times each occurs, in natural (numeric-aware) order.
function summarize(rows) {
  const counts = new Map();
  for (const row of rows) {
    const line = toCsvLine(row);
    counts.set(line, (counts.get(line) ?? 0) + 1);
  }
  return [...counts].sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true }));
}

function formatSummaryCsv(summary) {
  return `${[`${HEADER},Count`, ...summary.map(([line, count]) => `${line},${count}`)].join('\n')}\n`;
}

function parseArgs(argv) {
  const options = { input: 'rawlog.txt', output: null };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '-o' || arg === '--output') options.output = argv[++i];
    else if (arg === '-h' || arg === '--help') options.help = true;
    else if (arg.startsWith('-')) throw new Error(`Unknown option ${arg}`);
    else options.input = arg;
  }
  options.output ??= path.join(path.dirname(options.input), 'alchemy-table.csv');
  return options;
}

function main(argv) {
  const options = parseArgs(argv);
  if (options.help) {
    console.log('Usage: node tools/parse-sbot-alchemy-log.cjs [rawlog.txt] [-o alchemy-table.csv]');
    console.log('Also writes the per-row counts next to the table, e.g. alchemy-table-summary.csv.');
    return 0;
  }
  const text = fs.readFileSync(options.input, 'utf8');
  const result = parseLog(text);
  const report = verifyLog(text, result);
  const summary = summarize(result.rows);
  const { dir, name, ext } = path.parse(options.output);
  const summaryOutput = path.join(dir, `${name}-summary${ext}`);
  fs.writeFileSync(options.output, formatCsv(result.rows));
  fs.writeFileSync(summaryOutput, formatSummaryCsv(summary));

  console.log(`Wrote ${result.rows.length} rows to ${options.output}`);
  console.log(`Wrote ${summary.length} unique rows with counts to ${summaryOutput}`);
  console.log('\nLog lines vs table rows:');
  for (const check of report.checks) {
    console.log(`  ${check.ok ? 'OK  ' : 'FAIL'} ${check.name.padEnd(32)} log ${String(check.inLog).padStart(6)}  table ${String(check.inTable).padStart(6)}`);
  }
  console.log(`\nElixir attempts: ${report.attempts}; Lucky/Steady consumed by attempts (not actions): ${report.stonesConsumed}`);
  console.log(`"Adding Lucky/Steady now" hint lines without a following stone action: ${report.hintsWithoutStone}`);
  console.log(`Rows with unknown current plus (log never reveals it): ${report.unknownCurrent}`);
  for (const [title, list] of [['Anomalies', result.anomalies], ['Unrecognized alchemy lines', result.unrecognized]]) {
    console.log(`${title}: ${list.length}`);
    for (const entry of list.slice(0, 20)) console.log(`  line ${entry.line}: ${entry.message ?? entry.text}`);
  }
  console.log(`\n${report.ok ? 'All alchemy lines captured.' : 'CHECKS FAILED.'}`);
  return report.ok ? 0 : 1;
}

if (require.main === module) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
}

module.exports = { parseLog, verifyLog, formatCsv, summarize, formatSummaryCsv };
