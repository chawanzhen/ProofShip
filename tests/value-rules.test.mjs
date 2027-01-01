import test from 'node:test';
import assert from 'node:assert/strict';
import { readmeChecks } from '../src/readme.mjs';
import { validateChecks } from '../src/runtime.mjs';
import { valueRules } from '../src/value-rules.mjs';

function rules(description, lines, api = '', name = 'demo') {
  const markdown = [description, '```js', ...lines, '```', api].join('\n');
  const hints = { mode: 'require', typed: [] };
  const examples = readmeChecks(name, markdown, hints);
  const rows = valueRules({ name, markdown, ...hints, examples });
  if (rows.length) validateChecks(rows, true);
  const counts = new Map();
  for (const row of rows) {
    assert.match(row.source, /^rule:[a-z-]+:README:L\d+$/);
    assert.ok(row.args && Object.hasOwn(row, 'equals'));
    counts.set(row.export, (counts.get(row.export) ?? 0) + 1);
    assert.ok(counts.get(row.export) <= 20);
  }
  return rows;
}

test('a direct copy call preserves nested JSON values, without claiming reference independence', () => {
  const code = ["import { copy as f } from 'demo'", 'const tree = {', '  first: 1', '}', 'const out = f(tree)'];
  const rows = rules('Deep copies objects and arrays.', code);
  assert.ok(rows.some(r => Array.isArray(r.args[0])));
  assert.ok(rows.some(r => JSON.stringify(r.args[0]).includes('null')));
  for (const row of rows) {
    assert.equal(row.export, 'copy');
    assert.equal(row.mode, 'import');
    assert.deepEqual(row.equals, row.args[0]);
    assert.notEqual(row.equals, row.args[0]);
  }
  assert.deepEqual(rules('Serializes objects and arrays.', code), []);
  for (const binding of ["const f = require('demo')()", "import f from 'demo/sub'", "import f from 'elsewhere'"]) {
    assert.deepEqual(rules('Deep clone objects and arrays.', [binding, ...code.slice(1)]), []);
  }
  assert.deepEqual(rules('Deep clone objects and arrays.', [...code.slice(0, -1), 'f = other', 'f(tree)']), []);
  assert.deepEqual(rules('Deep clone objects and arrays.', [code[0], 'f(unrelated)']), []);
  assert.deepEqual(rules('Deep clone objects and arrays.', [code[0], 'f({x: 1}) // 0']), []);
  assert.deepEqual(rules('Does not deep clone objects and arrays.', code), []);
});

test('merge combines nested objects and only assumes precedence and concatenation when documented', () => {
  const code = ["const combine = require('demo')"];
  const api = '## `combine(x, y, [options])`\nMerge two objects x and y deeply.';
  const policies = '\nAt the same key, the value from `y` will appear in the result.\nBy default, arrays are merged by concatenating them.';
  const rows = rules('Recursive merge.', code, api + policies);
  assert.ok(rows.some(r => r.args[0].a?.x === 1 && r.args[1].a?.y === 2 && r.equals.a.x === 1 && r.equals.a.y === 2));
  assert.ok(rows.some(r => r.args[0].a === 1 && r.args[1].a === false && r.equals.a === false));
  assert.ok(rows.some(r => Array.isArray(r.args[0].a) && r.equals.a.join() === '1,2,2,3'));
  const limited = rules('Recursive merge.', code, api);
  assert.ok(limited.length && limited.length < rows.length);
  assert.deepEqual(rules('Recursive merge.', code, api.replace('combine', 'another') + policies), []);
});

test('deep equality distinguishes types and nested changes and ignores object key order', () => {
  const code = ["import { matches as same } from 'demo'", 'same({p: 3}, {p: 3}) // true'];
  const rows = rules('Check for deep equality.', code);
  assert.ok(rows.some(r => r.equals === false && r.args[0] === 1 && r.args[1] === '1'));
  assert.ok(rows.some(r => r.equals === true && JSON.stringify(r.args[0]) !== JSON.stringify(r.args[1])));
  assert.ok(rows.some(r => r.equals === false && r.args[0]?.a?.[0]?.x !== r.args[1]?.a?.[0]?.x));
  assert.ok(rows.every(r => r.export === 'matches' && r.source.endsWith(':README:L4')));
  assert.deepEqual(rules('Check for shallow equality.', code), []);
  assert.deepEqual(rules('Check for deep equality.', [...code, "same(1, '1') // true"]), []);
  assert.deepEqual(rules('Check for deep equality.', ['demo({}, {}) // true']), []);
});

test('Levenshtein requires a matching scalar example, preserves the receiver and excludes other methods', () => {
  const code = ["import api from 'demo'", "api.distance('ax', 'a') // 1", "api.closest('ax', ['a']) // 'a'"];
  const rows = rules('Calculate Levenshtein distance.', code);
  assert.ok(rows.some(r => r.args[0] === '' && r.args[1].length > 0 && r.equals === r.args[1].length));
  assert.ok(rows.some(r => r.args[0] === 'ab' && r.args[1] === 'ba' && r.equals === 2));
  assert.ok(rows.some(r => r.args[0] === '中文' && r.args[1] === '中间文' && r.equals === 1));
  assert.ok(rows.every(r => r.export === 'distance' && r.receiver === 'default' && r.args.every(s => !/[\ud800-\udfff]/.test(s))));
  assert.deepEqual(rules('Calculate Hamming distance.', code), []);
  assert.deepEqual(rules('Calculate Damerau-Levenshtein distance.', code), []);
  assert.deepEqual(rules('Calculate Levenshtein distance.', [...code, "api.distance('ab', 'ba') // 1"]), []);
  assert.deepEqual(rules('Calculate Levenshtein distance.', [code[0], code[2]]), []);
  assert.deepEqual(rules('Calculate Levenshtein distance.', [...code, "api.hamming('a', 'b') // 1"]), []);
});

test('renaming a dependency preserves semantic evidence and its name alone grants no checks', () => {
  const compute = (name, label) => rules(label, ["const fn = require('" + name + "')", "fn('a','ab') // 1"], '', name);
  const label = 'Use Levenshtein distance.';
  assert.deepEqual(compute('red', label), compute('@example/blue', label));
  assert.deepEqual(compute('levenshtein-distance', 'Compare words.'), []);
});

test('sorted search uses explicit method descriptions and unique ascending values', () => {
  const api = ['## `q.has(list, value)`', 'Check if a value is in the list.',
    '## `q.gt(list, value)`', 'Get the index of the first value that is `>`.', 'If not found -1 is returned.',
    '## `q.gte(list, value)`', 'Get the index of the first value that is `>=`.', 'If not found -1 is returned.',
    '## `q.add(list, value)`', 'Insert into the list.'].join('\n');
  const code = ["const q = require('demo')"];
  const rows = rules('Search a sorted array.', code, api);
  assert.deepEqual(new Set(rows.map(r => r.export)), new Set(['has', 'gt', 'gte']));
  for (const { args: [list, x], receiver, export: key, equals } of rows) {
    assert.equal(receiver, 'module');
    assert.ok(list.every((v, i) => i === 0 || v > list[i - 1]));
    assert.equal(equals, key === 'has' ? list.includes(x) : list.findIndex(v => key === 'gt' ? v > x : v >= x));
  }
  assert.ok(rows.some(r => r.export === 'gt' && r.equals === -1));
  assert.ok(rows.some(r => r.export === 'gte' && r.equals === 0));
  assert.deepEqual(rules('Search an unsorted array.', code, api), []);
  assert.deepEqual(rules('Search a sorted array.', code, api.replaceAll('q.', 'other.')), []);
  assert.deepEqual(rules('Search a sorted array.', code, api + '\n' + api), rows);
});
