import test from 'node:test';
import assert from 'node:assert/strict';
import { mathReference } from '../src/math-reference.mjs';
import { readmeChecks } from '../src/readme.mjs';

const run = (intro, arity, lines, suffix = '') => {
  const doc = ['# renamed', intro, '## Usage', '~~~js', "const f = require('renamed')", ...lines, '~~~', suffix].join('\n');
  return mathReference(doc, [{ mode: 'require', arity }], readmeChecks('renamed', doc));
};

test('group signed integers with a documented comma, reject alternative grouping', () => {
  const desc = 'Formats numbers with commas.';
  const lines = ['f(2015) // "2,015"', 'f(-4500) // "-4,500"'];
  assert.ok(run(desc, 1, lines).some(c => c.equals === '-12,003,456'));
  assert.deepEqual(run(desc, 1, [...lines, 'f(1234567) // "12,34,567"']), []);
  assert.deepEqual(run('Formats numbers.', 1, lines), []);
});

test('natural numbers need an explicit convention for zero', () => {
  const desc = 'Checks whether a value is a natural number.';
  const lines = ['f(3) // true', 'f(0) // false'];
  const rows = run(desc, 1, lines);
  for (const x of [-7, 2.5, 1]) assert.equal(rows.find(c => c.args[0] === x).equals, x === 1);
  assert.deepEqual(run(desc, 1, lines.slice(0, 1)), []);
  assert.deepEqual(run(desc, 1, ['f(0) // true', 'f(3) // true']), []);
});

test('hex examples must establish channel order and return type', () => {
  const desc = 'Convert a hex color to RGB.';
  const rows = run(desc, 1, ["f('#203040') // [32,48,64]"]);
  assert.deepEqual(rows.find(c => c.args[0] === '#abcdef').equals, [171, 205, 239]);
  for (const result of ['', ' // [64,48,32]', ' // {r:32,g:48,b:64}'])
    assert.deepEqual(run(desc, 1, ["f('#203040')" + result]), []);
});

test('chunk only complete groups of a demonstrated size parameter', () => {
  const desc = 'Split an array into chunks of size n.';
  const rows = run(desc, 2, ['f([1,2,3,4],2) // [[1,2],[3,4]]']);
  assert.ok(rows.length);
  for (const { args: [a, n], equals } of rows) {
    assert.deepEqual(equals.flat(), a);
    assert.ok(equals.every(chunk => chunk.length === n));
  }
  assert.deepEqual(run(desc, 2, ['f([1,2,3,4],2) // [[1,3],[2,4]]']), []);
});

test('sorted quantile uses documented loader and odd medians or endpoints', () => {
  const desc = 'Computes a quantile for sorted array of numbers.';
  const entry = { mode: 'import', export: 'renamed', arity: 2 };
  const call = { mode: 'import', export: 'renamed', source: 'README:L6', args: [[1, 4, 9], 0.3] };
  const rows = mathReference(desc, [entry], [call]);
  assert.ok(rows.length > 0 && rows.length <= 24);
  for (const { args: [a, p], equals, source, mode, export: key } of rows) {
    assert.equal(source, 'oracle:math:quantile');
    assert.equal(mode, entry.mode);
    assert.equal(key, entry.export);
    assert.equal(equals, a[(a.length - 1) * p]);
  }
  for (const patch of [{ source: 'observed:README:L6' }, { mode: 'require' }, { receiver: 'module' },
    { args: [[2,1], 0.9] }, { args: [0.2, [3,4]] }, { args: [[1,2,3], 0.5], equals: 3 }])
    assert.deepEqual(mathReference(desc, [entry], [{ ...call, ...patch }]), []);
  for (const bad of ['# ' + desc, '## Related\n' + desc, desc + '\n## Limits\nOnly accepts positive numbers.'])
    assert.deepEqual(mathReference(bad, [entry], [call]), []);
  assert.deepEqual(mathReference(desc, [entry, { ...entry, export: 'other' }], [call]), []);
});
test('optional separators require the advertised API and a documented sibling', () => {
  const doc = ['# renamed', '## Usage', '~~~js', "const f = require('renamed')",
    'f(4820) // "4,820"', 'f(-3023) // "-3,023"', 'f(-3023, ".") // "-3.023"',
    '~~~', '## API', "### f(number, [separator=','], [decimalPoint='.'])", '* {String} Comma formatted number',
    '### make(separator, decimalPoint)'].join('\n');
  const entries = [{ mode: 'require', arity: 3 }, { mode: 'require', arity: 2, export: 'make' }];
  const calls = readmeChecks('renamed', doc);
  const rows = mathReference(doc, entries, calls);
  assert.ok(rows.length > 0 && rows.every(r => !r.export && r.args.length === 1));
  assert.deepEqual(mathReference(doc.replace('### make', '### other'), entries, calls), []);
});

import { chunkDomain } from '../src/math-reference.mjs';

test('chunk size filtering applies only to speculative calls on the documented method', () => {
  const row = { mode: 'require', export: 'divide', source: 'oracle:math:chunks' };
  const safe = chunkDomain([row]);
  for (const source of ['explore:edge', 'boundary:README:L9', 'explore:feedback', 'explore:constraint:guard']) {
    const bad = { ...row, source, args: [[1, 2, 3], -2] };
    assert.equal(safe(bad), false);
    assert.equal(safe({ ...bad, args: [[1], 0.5] }), false);
    assert.equal(safe({ ...bad, args: [[1], 1] }), true);
    assert.equal(safe({ ...bad, equals: null }), true);
    assert.equal(safe({ ...bad, export: 'other' }), true);
    assert.equal(safe({ ...bad, source: 'README:L9' }), true);
    assert.equal(safe({ ...bad, source: 'explore:downstream:client' }), true);
    assert.equal(chunkDomain([])(bad), true);
  }
});
