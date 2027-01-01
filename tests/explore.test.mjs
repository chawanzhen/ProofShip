import test from 'node:test';
import assert from 'node:assert/strict';
import { expand } from '../src/explore.mjs';
import { generate } from '../src/generate.mjs';
import { learnSuite } from '../src/learn.mjs';
import { evidenceGaps, entryKey } from '../src/requirements.mjs';
import { validateChecks } from '../src/runtime.mjs';

const entry = { mode: 'require', export: 'limit' };
const literal = { ...entry, source: 'README:L3', args: [4], equals: 4 };
const observed = { ...entry, source: 'observed:explore:edge', args: [5], equals: 5 };
const direct = { ...entry, source: 'README:L6', args: [6], equals: 6 };

test('each learned method needs independent evidence and distinct argument values', () => {
  assert.deepEqual(evidenceGaps([literal, direct], []), []);
  assert.deepEqual(evidenceGaps([literal, observed], []), ['diversity:require:limit']);
  assert.deepEqual(evidenceGaps([literal, { ...literal, source: 'README:L9' }], []), ['diversity:require:limit']);
  assert.deepEqual(evidenceGaps([observed, { ...observed, args: [3] }], []), ['independent:require:limit']);
  assert.deepEqual(evidenceGaps([literal, direct], ['import:limit']), ['independent:import:limit']);
  assert.deepEqual(evidenceGaps([{ ...literal, args: [] }], []), []);
  assert.deepEqual(evidenceGaps([{ ...literal, args: ['x'], equals: 'x', inverse: 'undo' }], []),
    ['independent:require:limit']);
  assert.notEqual(entryKey({ mode: 'require' }), entryKey({ mode: 'require', export: '<module>' }));
});

test('exploration shares the budget and never calls undeclared write methods', () => {
  const surface = ['format', 'scale', 'parse', 'sort', 'writeFile', 'remove'].map(name =>
    ({ mode: 'require', export: name, arity: 1 }));
  const original = { checks: [literal] };
  const { checks } = expand(original, surface);
  assert.equal(checks.length, 80);
  assert.deepEqual(checks[0], literal);
  assert.deepEqual(original.checks, [literal]);
  assert.ok(checks.every(row => !['writeFile', 'remove'].includes(row.export)));
  for (const { export: name } of surface.slice(0, 4))
    assert.ok(checks.filter(row => row.export === name).length >= 10);
  validateChecks(checks, true);
});

test('a boundary answer comes from a documented mathematical rule even if the old implementation is wrong', () => {
  const markdown = ['# Adjust', 'Clamp a number between two values.', '## Usage',
    '~~~js', "const limit = require('adjust');", 'limit(12, 1, 9) // 9', '~~~'].join('\n');
  const pkg = { manifest: { name: 'adjust' }, files: new Map([['README.md', Buffer.from(markdown)]]) };
  const generated = generate(pkg, 'a'.repeat(64), false, true);
  const expanded = expand(generated, [{ mode: 'require', arity: 3 }]);
  const run = expanded.checks.map(c => c.args ? { status: 'PASS', returns: 'sync', value: c.args[0] } : {status:'PASS'});
  const frozen = learnSuite(expanded, run, structuredClone(run), ['require:<module>']);
  const edge = frozen.checks.find(c => c.source.startsWith('oracle:rule:clamp:') && c.args[0] === 0);
  assert.equal(edge.equals, 1);
  assert.ok(frozen.conflicts.length >= 2);
  assert.equal(frozen.checks.find(c => c.source === 'README:L6').equals, 9);
});

test('failed speculative cases cannot become requirements or erase existing claims', () => {
  const suite = { checks: [literal, { ...entry, args: [0], source: 'explore:edge' }] };
  const first = [{ status:'PASS', returns:'sync', value:4 }, { status:'FAIL', code:'CALL_ERROR' }];
  const result = learnSuite(suite, first, first, [entryKey(entry)]);
  assert.deepEqual(result.checks, [literal]);
  assert.deepEqual(result.conflicts, []);
  assert.equal(result.required.length, 1);
});

test('a failed pre-existing boundary is still visible when exploration rediscovers it', () => {
  const prior = { mode: 'require', args: [0], source: 'boundary:README:L2' };
  const expanded = expand({ checks: [prior] }, [{ mode: 'require', arity: 1 }]);
  const failed = expanded.checks.map(() => ({ status: 'FAIL', code: 'CALL_ERROR' }));
  assert.deepEqual(learnSuite(expanded, failed, failed).checks, [prior]);
});
