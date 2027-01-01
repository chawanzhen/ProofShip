import assert from 'node:assert/strict';
import test from 'node:test';
import { missingRequirements } from '../src/requirements.mjs';

const call = { mode: 'require', export: 'id', args: [], source: 'README:L1' };
const entries = { perEntry: true, required: [] };

test('only called entries need an expectation, and smoke needs none', () => {
  const checks = [
    { mode: 'import', source: 'manifest:root' },
    { mode: 'require', export: 'other', callable: true, source: 'types' },
    call, call, { ...call, mode: 'import' }, { mode: 'require', args: [], source: 'usage' },
  ];
  assert.deepEqual(missingRequirements('lookup', checks, { perEntry: false, required: [] }), []);
  assert.deepEqual(missingRequirements('lookup', checks, entries),
    ['entry:import:id', 'entry:require:<module>', 'entry:require:id']);
  checks.push({ ...call, args: [1], equals: 0 }, { ...call, mode: 'import', equals: false },
    { mode: 'require', args: [], equals: null, source: 'usage' });
  assert.deepEqual(missingRequirements('lookup', checks, entries), []);
});

test('the CommonJS module and an export literally named <module> are separate entries', () => {
  const checks = [{ ...call, export: '<module>', equals: '' }, { mode: 'require', args: [], source: 'usage' }];
  assert.deepEqual(missingRequirements('lookup', checks, entries), ['entry:require:<module>']);
  delete checks[0].equals;
  assert.deepEqual(missingRequirements('lookup', checks, entries), ['entry:require:%3Cmodule>', 'entry:require:<module>']);
});

test('required checks match the named package and all fields except the source label', () => {
  const check = { mode: 'import', export: 'default', args: [{ x: 1, y: 2 }], equals: null, returns: 'sync' };
  const policy = { perEntry: false, required: [
    { id: 'lookup-null', package: 'lookup', check },
    { id: 'unrelated', package: 'elsewhere', check: { ...check, equals: true } },
  ] };
  const row = Object.freeze({ source: 'manual', returns: 'sync', equals: null,
    args: [{ y: 2, x: 1 }], export: 'default', mode: 'import' });
  assert.deepEqual(missingRequirements('lookup', [row], policy), []);
  const { equals, ...noValue } = row;
  const { returns, ...noKind } = row;
  for (const candidate of [
    noValue, noKind, { ...row, equals: false }, { ...row, returns: 'promise' },
    { ...row, mode: 'require' }, { ...row, export: 'other' }, { ...row, args: [{ x: 1 }] },
    { ...row, receiver: 'module' }, { ...row, extra: true },
    { ...row, args: [{ x: 1, y: 2, source: 'input' }] },
    { ...row, setup: { property: 'setting', from: './config', export: 'default' } },
  ]) assert.deepEqual(missingRequirements('lookup', [candidate], policy), ['lookup-null']);
});

test('a round trip cannot replace a required direct call, and missing IDs are unique', () => {
  const check = { mode: 'require', export: 'encode', args: ['x'], equals: 'x' };
  const rule = { id: 'direct', package: 'lookup', check };
  const checks = [{ ...check, inverse: 'decode', source: 'roundtrip' }, call];
  assert.deepEqual(missingRequirements('lookup', checks, { perEntry: true, required: [rule, rule] }),
    ['direct', 'entry:require:id']);
});
