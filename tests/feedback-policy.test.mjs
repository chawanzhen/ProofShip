import test from 'node:test';
import assert from 'node:assert/strict';
import { evidenceGaps } from '../src/requirements.mjs';
import { generate } from '../src/generate.mjs';
import { extendSuite, suiteText } from '../src/learn.mjs';

test('a string parameter described as one character gets a single code point', () => {
  const files = new Map([['index.d.ts', Buffer.from('export function lookup(value: string, character: string): number;')]]);
  const suite = generate({ manifest: { name: 'lookup' }, files }, 'a'.repeat(64));
  assert.deepEqual(suite.checks.find(c => c.source.startsWith('types:')).args, ['Hello World', 'a']);
});

test('additional claims fit the serialized byte budget without overwriting earlier evidence', () => {
  const suite = { schema: 'proofship.suite.v4', checks: [base], required: ['a'.repeat(64)] };
  const extra = Array.from({length: 30}, (_, i) => ({mode:'require', args:[i], source:'explore:feedback'}));
  const rows = extra.map(() => ({status:'PASS', returns:'sync', value:'雪'.repeat(2400)}));
  const after = extendSuite(suite, extra, rows, rows);
  assert.ok(Buffer.byteLength(suiteText(after)) <= 65536);
  assert.ok(after.checks.length > 1 && after.checks.length < 30);
  assert.equal(after.checks[0], base);
  assert.ok(after.required.includes(suite.required[0]));
});

const base = { mode: 'require', source: 'README:L8', args: [10], equals: 'ten', returns: 'sync' };
const probes = Array.from({ length: 12 }, (_, i) => ({ ...base, args: [i + 20],
  equals: String(i), source: 'observed:explore:feedback' }));
const gaps = checks => evidenceGaps(checks, ['require:<module>'], 'proofship.suite.v4');

test('one documented value needs a repeatable neighborhood of distinct typed feedback', () => {
  assert.deepEqual(gaps([base, ...probes]), []);
  assert.deepEqual(evidenceGaps([base, ...probes], [], 'proofship.suite.v3'), ['diversity:require:<module>']);
  assert.deepEqual(gaps(probes), ['independent:require:<module>']);
  for (const rows of [
    probes.slice(1), probes.map(c => ({ ...c, args: [21] })), probes.map(c => ({ ...c, equals: 'same' })),
    probes.map(c => ({ ...c, args: [String(c.args[0])] })), probes.map(c => ({ ...c, returns: 'promise' })),
    probes.map(c => ({ ...c, args: [c.args[0], 0] })), probes.map(c => ({ ...c, export: 'other' })),
    probes.map(c => ({ ...c, equals: false })), probes.map(c => ({ ...c, source: 'observed:manual' })),
  ]) assert.ok(gaps([base, ...rows]).includes('diversity:require:<module>'));
  assert.ok(gaps([{ ...base, source: 'inferred:L9' }, ...probes]).length);
});

test('a v4 suite cannot approve a truncated entry list or use a repeated argument as independent evidence', () => {
  assert.ok(evidenceGaps([base, { ...base }], [], 'proofship.suite.v4').length);
  const ids = Array.from({ length: 81 }, (_, i) => 'require:f' + i);
  const calls = ids.map((_, i) => ({ ...base, args: [], export: 'f' + i }));
  assert.ok(evidenceGaps(calls, ids, 'proofship.suite.v4').includes('partial:surface'));
});
