import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boundaries } from '../src/boundaries.mjs';

const contains = (list, args) => list.some(item => JSON.stringify(item) === JSON.stringify(args));

test('invalid strings and reversed aliases do not become boundary probes', () => {
  assert.deepEqual(boundaries({ args: ['\ud800'] }), []);
  assert.deepEqual(boundaries({ args: [{}, {}], aliases: [[0, 1]] }), []);
  assert.ok(contains(boundaries({ args: ['5px'] }).slice(0, 6), ['6px']));
});

test('the first few calls vary every argument and straddle a numeric threshold', () => {
  const args = ['ready', 8, true];
  const top = boundaries({ args }).slice(0, 10);
  for (const candidate of [['', 8, true], ['ready', 7, true], ['ready', 9, true], ['ready', 8, false], ['ready', 8]])
    assert.ok(contains(top, candidate));
  assert.ok(boundaries({ args: ['label'] }).some(a => a[0] === 'label' && a.length === 2));
  assert.ok(contains(boundaries({ args: [true, true, true] }), [true, true]));
});

test('aliases survive replacement and omission, with independent candidates and seed', () => {
  const row = { args: [[1, 2], { strict: true }, [1, 2], 4], aliases: [[2, 0]] };
  const before = structuredClone(row);
  const calls = boundaries(row);
  assert.ok(calls.some(([list]) => list.length === 0));
  assert.ok(calls.some(([, options]) => options.strict === false));
  assert.ok(calls.some(a => a.length === 3));
  for (const args of calls) {
    assert.ok(Array.isArray(args[0]));
    assert.strictEqual(args[0], args[2]);
  }
  calls[0][0].push(99);
  assert.deepEqual(row, before);
  assert.deepEqual(calls.slice(1), boundaries(row).slice(1));
  assert.ok(boundaries({ args: [{}, {}], aliases: [[1, 0]] }).every(a => a.length >= 2 && a[0] === a[1]));
  const pair = boundaries({ args: [{ x: 2 }, { x: 1 }] }).find(([a, b]) => a.x === 2 && b?.x === 2);
  assert.notStrictEqual(pair[0], pair[1]);
});

test('string probes keep recognizable formats and include general Unicode and escaping cases', () => {
  for (const [input, edge] of [['12ms', '0ms'], ['2023-02-01', '2024-02-29'], ['2.1.0', '1.0.0-rc.1']])
    assert.ok(contains(boundaries({ args: [input] }).slice(0, 10), [edge]));
  const list = boundaries({ args: ['abc'] });
  assert.ok(list.some(([s]) => /\p{Extended_Pictographic}/u.test(s)));
  assert.ok(list.some(([s]) => /[<&]/.test(s)));
});

test('unknown signatures include a zero-argument call, mixed tuples and optional arguments', () => {
  assert.ok(contains(boundaries({ arity: 0 }), []));
  const unary = boundaries({ arity: 1 });
  for (const value of [0, -1, false, null, '', [], {}]) assert.ok(contains(unary, [value]));
  for (const arity of [1, 2, 3]) {
    const calls = boundaries({ arity });
    const full = calls.slice(0, 10).filter(a => a.length === arity);
    assert.ok(full.some(a => a.every(Number.isFinite)));
    assert.ok(full.some(a => typeof a[0] === 'string'));
    assert.ok(full.some(a => Array.isArray(a[0])));
    assert.ok(calls.some(a => a.length === arity - 1));
    if (arity < 3) assert.ok(calls.some(a => a.length === arity + 1));
  }
});

test('candidate lists stay deterministic, distinct, bounded and losslessly serializable', () => {
  for (const row of [{ arity: 0 }, { arity: 1 }, { args: [Number.MAX_SAFE_INTEGER] },
    { args: [0] }, { args: [1, 2, 3] }, { args: ['x', 'y'] }, { args: [null] }]) {
    const list = boundaries(row);
    assert.ok(list.length > 0 && list.length <= 56);
    assert.deepEqual(list, boundaries(row));
    assert.deepEqual(list, JSON.parse(JSON.stringify(list)));
    assert.equal(new Set(list.map(item => JSON.stringify(item))).size, list.length);
    assert.ok(!contains(list, row.args));
    assert.ok(!list.flat().some(n => Number.isInteger(n) && !Number.isSafeInteger(n)));
  }
  for (const unsafe of [-0, Infinity, NaN, Number.MAX_SAFE_INTEGER + 1])
    assert.deepEqual(boundaries({ args: ['ok', { n: unsafe }] }), []);
});
