import test from 'node:test';
import assert from 'node:assert/strict';
import { followUps } from '../src/followups.mjs';
import { expand } from '../src/explore.mjs';

const entry = { mode: 'require', arity: 1 };
const seed = { mode: 'require', args: ['input'], source: 'README:L3' };
const pass = value => ({ status: 'PASS', returns: 'sync', value });

test('an accepted array and group size generate whole and partial groups', () => {
  const sample = { ...seed, args: [[4, 5], 3] };
  const checks = followUps({ checks: [sample] }, [{ ...entry, arity: 2 }], [pass(1)], [pass(1)]);
  for (const length of [2, 3, 4, 6, 7]) assert.ok(checks.some(c => c.args[0]?.length === length && c.args[1] === 3));
});
const run = (value, check = seed, other = pass(value)) =>
  followUps({ checks: [check] }, [entry], [pass(value)], [other]);

test('follow stable output back into a compatible argument without freezing a claim', () => {
  const rows = run('unique result');
  assert.ok(rows.some(c => c.args[0] === 'unique result'));
  assert.ok(rows.some(c => c.args[0] === 'input!'));
  assert.ok(!run('other').some(c => c.args[0] === 'unique result'));
  assert.ok(rows.every(c => c.mode === 'require' && c.source === 'explore:feedback' &&
    Object.keys(c).length === 3 && c.args[0] !== 'input'));
  assert.deepEqual(run('result', seed, pass('different')), []);
  assert.deepEqual(run('result', seed, { status: 'FAIL' }), []);
  assert.deepEqual(run('result', seed, { ...pass('result'), returns: 'promise' }), []);
});

test('different boolean results trigger a numeric midpoint probe', () => {
  const suite = { checks: [100, 246].map(n => ({ ...seed, args: [n] })) };
  for (const changed of [true, false]) {
    const run = [pass(false), pass(changed)];
    const probes = followUps(suite, [entry], run, run);
    assert.equal(probes.some(row => row.args[0] === 173), changed);
  }
});

test('units and different scripts get a share of the early candidates', () => {
  const rows = run(7200, { ...seed, args: ['2h'] });
  assert.ok(rows.some(c => c.args[0] === '10h'));
  assert.ok(rows.slice(0, 24).some(c => /\p{Script=Han}/u.test(c.args[0])));
});

test('skip effects, non-plain calls and unsafe responses', () => {
  for (const field of ['receiver', 'setup', 'project', 'inverse', 'aliases'])
    assert.deepEqual(run('x', { ...seed, [field]: true }), []);
  for (const value of [-0, NaN, Infinity, undefined, 2n, '\ud800', 'x'.repeat(1000),
    { constructor: 3 }, [{ prototype: 2 }], JSON.parse('{"__proto__":1}')])
    assert.deepEqual(run(value), []);
  for (const name of ['setValue', 'remove', 'writeFile', 'register', 'load_file']) {
    const checks = [{ ...seed, export: name }];
    assert.deepEqual(followUps({ checks }, [{ ...entry, export: name }], [pass('x')], [pass('x')]), []);
  }
});

test('alternate exports, vary argument counts and never repeat the expanded suite', () => {
  const surface = [entry, { mode: 'import', export: 'compare', arity: 2 },
    { mode: 'require', export: 'clamp', arity: 3 }];
  const suite = expand({ checks: [] }, surface);
  const observations = suite.checks.map(c => pass(c.args[0]));
  const before = structuredClone([suite, observations]);
  const rows = followUps(suite, surface, observations, observations);
  assert.deepEqual(rows, followUps(suite, surface, observations, observations));
  assert.equal(rows.length, 240);
  assert.deepEqual(rows.slice(0, 3).map(c => c.export), [undefined, 'compare', 'clamp']);
  const key = c => JSON.stringify([c.mode, c.export, c.args]);
  const seen = new Set(suite.checks.map(key));
  for (const row of rows) {
    assert.ok(!seen.has(key(row)));
    seen.add(key(row));
    assert.deepEqual(JSON.parse(JSON.stringify(row)), row);
  }
  for (const args of [[42], ['hello world'], [[1, 2, 3]], [{ a: 1, b: 2 }], [2, 3], [5, 0, 10]])
    assert.ok(rows.some(c => JSON.stringify(c.args) === JSON.stringify(args)));
  assert.deepEqual([suite, observations], before);
});

test('one stable shape can discover other optional argument counts without changing the old checks', () => {
  const rows = run('changed');
  assert.ok(rows.some(r => r.args.length === 2 && r.args.every(Number.isInteger)));
  assert.ok(rows.some(r => r.args.length === 3 && r.args.every(Number.isInteger)));
  assert.ok(rows.some(r => r.args.length === 1 && Array.isArray(r.args[0])));
  assert.ok(rows.length <= 240);
});
