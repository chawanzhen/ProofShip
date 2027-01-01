import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { generate } from '../src/generate.mjs';
import { fingerprint, learnSuite } from '../src/learn.mjs';
import { validateChecks } from '../src/runtime.mjs';

const draft = checks => ({ schema: 'proofship.suite.v1', package: 'sample', baselineSha256: 'a'.repeat(64), checks });
const call = { mode: 'require', source: 'README:L3', args: [] };
const pass = (value, returns = 'sync') => ({ status: 'PASS', value, returns });
const fail = { status: 'FAIL', code: 'CALL_ERROR' };
const saved = suite => JSON.stringify(suite, null, 2) + '\n';

test('fingerprints sort nested keys, retain array order and omit only the outer source', () => {
  const value = JSON.parse('{"source":"data","2":true,"10":false,"__proto__":0}');
  const row = { ...call, args: [value, 2], equals: null, returns: 'sync', export: undefined };
  const json = '{"args":[{"10":false,"2":true,"__proto__":0,"source":"data"},2],"equals":null,"mode":"require","returns":"sync"}';
  const expected = createHash('sha256').update(json).digest('hex');
  assert.equal(fingerprint(row), expected);
  for (const field of [{ source: 'observed:README:L3' }, { returns: 'promise' }, { equals: 1 }, { export: 'f' },
    { aliases: [[1, 0]] }, { receiver: 'module' }, { setup: { from: './options' } }, { inverse: 'decode' }, { project: 'version' }])
    assert.notEqual(fingerprint({ ...row, ...field }), expected);
  assert.equal(fingerprint({ ...row, source: 'another line' }), expected);
  assert.notEqual(fingerprint({ ...row, args: [2, value] }), expected);
  assert.notEqual(fingerprint({ ...row, args: [{ ...value, source: 'different' }, 2] }), expected);
});

test('learning preserves conflicting documentation and adds only repeatable calls to the required set', () => {
  const markdown = ['~~~js', "const check = require('sample')", "check('doc') // 'ok'", 'check()', '~~~'].join('\n');
  const files = new Map([['README.md', Buffer.from(markdown)]]);
  const suite = generate({ manifest: { name: 'sample' }, files }, 'a'.repeat(64));
  const original = structuredClone(suite);
  const first = suite.checks.map(() => fail);
  first[0] = { status: 'PASS' };
  first[1] = pass('contradiction', 'promise');
  first[2] = pass(null, 'promise');
  first[3] = pass({ y: 2, x: 1 });
  first[4] = pass(0);
  first[5] = pass(false);
  const second = structuredClone(first);
  second[3].value = { x: 1, y: 2 };
  second[4].value = 1;
  second[5].returns = 'promise';
  first[6] = pass(10);
  const result = learnSuite(suite, first, second);
  const expected = JSON.parse(saved(suite)).checks;
  expected[2] = { ...expected[2], source: 'observed:README:L4', returns: 'promise', equals: null };
  expected[3] = { ...expected[3], source: 'observed:boundary:README:L3', returns: 'sync', equals: { x: 1, y: 2 } };
  assert.deepEqual(result, { ...draft(expected), schema: 'proofship.suite.v3', entries: [],
    conflicts: [fingerprint(expected[1])],
    required: expected.slice(1, 4).map(fingerprint).sort() });
  assert.deepEqual(suite, original);
  validateChecks(JSON.parse(saved(result)).checks, true);
});

test('lossy, unreadable and invalid projected values remain probes', () => {
  const rows = [undefined, { key: NaN }, [-0], [Number.MAX_SAFE_INTEGER + 1], 1n, 'x'.repeat(8192)]
    .map(value => pass(value));
  const checks = rows.map((_, i) => ({ ...call, args: [i] }));
  checks.push({ ...call, project: 'version' }, { ...call, project: 'isoDate' },
    { ...call, returns: 'promise' }, call);
  rows.push(pass({ version: '1.0.0' }), pass('invalid'), pass(1), { status: 'PASS', value: 2 });
  const result = learnSuite(draft(checks), rows, structuredClone(rows));
  assert.deepEqual(result.checks, checks);
  assert.deepEqual(result.required, []);
});

test('different origins keep distinct fingerprints across JSON round trips', () => {
  const doc = { ...call, project: 'version', equals: '1.0.0', returns: 'sync' };
  const rows = [fail, pass('1.0.0')];
  const suite = draft([doc, { ...call, project: 'version' }]);
  const result = JSON.parse(saved(learnSuite(suite, rows, structuredClone(rows))));
  assert.deepEqual(result.checks, [doc, { ...doc, source: 'observed:README:L3' }]);
  assert.deepEqual(result.required, result.checks.map(fingerprint).sort());
});

test('reserve space for later exact answers and keep oversized observations as calls', () => {
  const checks = Array.from({ length: 10 }, (_, i) => ({ ...call, args: [i] }));
  checks.push({ ...call, equals: 'doc' });
  const first = [...Array(9).fill(pass('雪'.repeat(2500))), pass(false), fail];
  const result = learnSuite(draft(checks), first, structuredClone(first));
  assert.ok(Buffer.byteLength(saved(result)) <= 65536);
  assert.equal(result.checks[7].equals, first[7].value);
  assert.deepEqual(result.checks[8], checks[8]);
  assert.equal(result.checks[9].equals, false);
  assert.deepEqual(result.checks[10], checks[10]);
  assert.equal(result.required.length, 10);
});

test('the 64 KiB limit includes every fingerprint and the final newline', () => {
  const checks = Array.from({ length: 80 }, (_, i) => ({ ...call, args: [i], equals: '雪'.repeat(180) }));
  const expected = { ...draft(checks), schema: 'proofship.suite.v3', entries: [],
    conflicts: Array(80).fill('0'.repeat(64)), required: Array(80).fill('0'.repeat(64)) };
  checks[0].equals += 'x'.repeat(65536 - Buffer.byteLength(saved(expected)));
  const rows = checks.map(() => fail);
  assert.equal(Buffer.byteLength(saved(learnSuite(draft(checks), rows, structuredClone(rows)))), 65536);
  checks[0].equals += 'x';
  assert.throws(() => learnSuite(draft(checks), rows, structuredClone(rows)), /64 KiB/);
});


test('projected results and shared argument indexes survive learning', () => {
  const checks = [{ ...call, project: 'isoDate' }, { ...call, project: 'version' },
    { ...call, args: [{}, {}], aliases: [[1, 0]] }];
  const first = [pass('2024-02-29T12:34:56.000Z'), pass('v1'), pass(false)];
  const learned = learnSuite(draft(checks), first, structuredClone(first));
  assert.deepEqual(learned.checks, checks.map((row, i) =>
    ({ ...row, source: 'observed:' + row.source, equals: first[i].value, returns: 'sync' })));
  validateChecks(learned.checks, true);
});
