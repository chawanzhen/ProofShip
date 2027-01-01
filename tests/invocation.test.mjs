import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { createSync } from 'tar';
import { compare } from '../src/comparison.mjs';
import { runContract, validateChecks } from '../src/runtime.mjs';

const runtimeTest = Number(process.versions.node.split('.')[0]) >= 24 ? test : test.skip;
const call = { mode: 'require', export: 'convert', args: [2] };

function fixture(t, cjs, esm = '') {
  const cwd = mkdtempSync(join(tmpdir(), 'proofship-call-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true, maxRetries: 3 }));
  const manifest = { name: 'api', version: '1.0.0', exports: { require: './index.cjs', import: './index.mjs' } };
  const files = new Map([['package.json', JSON.stringify(manifest)], ['index.cjs', cjs], ['index.mjs', esm]]);
  mkdirSync(join(cwd, 'package'));
  for (const [path, source] of files) writeFileSync(join(cwd, 'package', path), source);
  const file = join(cwd, 'api.tgz');
  createSync({ cwd, file, gzip: true }, ['package']);
  const sha = createHash('sha256').update(readFileSync(file)).digest('hex');
  const contract = join(cwd, 'checks.json');
  function runtime(...checks) {
    writeFileSync(contract, JSON.stringify({ package: manifest.name, checks }));
    return runContract(contract, { manifest, files });
  }
  function diff(next, ...checks) {
    writeFileSync(contract, JSON.stringify({
      schema: 'proofship.suite.v1', package: manifest.name, baselineSha256: sha,
      checks: checks.map(check => ({ ...check, source: 'example' })),
    }));
    return compare({ baseline: file, baselineSha256: sha, archive: next.file, expected: next.sha, suite: contract });
  }
  return { file, sha, runtime, diff };
}

test('call options reject missing operands, unknown values and invalid projections', () => {
  for (const check of [
    { mode: 'require', receiver: 'module', args: [] }, { mode: 'import', export: 'run', receiver: 'default' },
    { mode: 'require', returns: 'sync' }, { mode: 'require', project: 'version' },
    { ...call, receiver: 'self' }, { ...call, returns: 'async' }, { ...call, project: 'other' },
    { ...call, project: 'version', equals: 1 },
    { ...call, project: 'version', args: ['a'], equals: 'a', inverse: 'undo' },
  ]) assert.throws(() => validateChecks([{ ...check, source: 'example' }], true));
});

runtimeTest('method calls use the selected module or default object, standalone calls stay unbound', async t => {
  const api = n => '({ scale: ' + n + ', convert(x) { return x * (this?.scale ?? 1) } })';
  const old = fixture(t, 'module.exports = ' + api(1));
  const next = fixture(t, 'module.exports = ' + api(2) + '; module.exports.default = ' + api(3),
    'export default ' + api(4) + '; export const scale = 5; export function convert(x) { return x * this.scale }');
  const method = { ...call, receiver: 'module' };
  const primary = { ...call, receiver: 'default' };
  assert.equal((await next.runtime(
    { ...call, equals: 2 }, { ...method, equals: 4 }, { ...primary, equals: 6 },
    { ...primary, mode: 'import', equals: 8 }, { ...method, mode: 'import', equals: 10 },
  )).verdict, 'PASSED');
  const result = await old.diff(next, { ...method, equals: 2 }, call);
  assert.equal(result.verdict, 'FAILED');
  assert.deepEqual(result.cases.map(c => [c.outcome, c.after.value]), [['VIOLATION', 4], ['UNCHANGED', 2]]);
});

runtimeTest('default and method lookups must each be own properties', async t => {
  const pkg = fixture(t, 'module.exports = Object.create({ default: { convert() { return 2 } } })',
    'export default Object.create({ convert() { return 2 } })');
  for (const mode of ['require', 'import']) {
    const result = await pkg.runtime({ ...call, mode, receiver: 'default', equals: 2 });
    assert.equal(result.runtime.checks[0].code, 'MISSING_EXPORT');
  }
});

runtimeTest('diff blocks either return kind change even with equal values or an explicit expectation', async t => {
  const sync = fixture(t, 'exports.convert = x => x');
  const asyncApi = fixture(t, 'exports.convert = async x => x === 2 ? x : x + 1');
  for (const [old, next, before, after] of [[sync, asyncApi, 'sync', 'promise'], [asyncApi, sync, 'promise', 'sync']]) {
    const report = await old.diff(next, call, { ...call, equals: 2 }, { ...call, returns: before }, { ...call, args: [3] });
    assert.equal(report.verdict, 'FAILED');
    assert.deepEqual(report.counts, { REGRESSION: 4 });
    assert.equal(report.cases[0].before.returns, before);
    assert.equal(report.cases[0].after.returns, after);
    const mismatch = await old.diff(old, { ...call, returns: after });
    assert.equal(mismatch.cases[0].outcome, 'VIOLATION');
    const result = await old.runtime({ ...call, equals: 2, returns: after });
    assert.equal(result.runtime.checks[0].code, 'WRONG_RETURN_KIND');
  }
});

runtimeTest('diff observes each return kind in a round trip', async t => {
  const old = fixture(t, 'exports.convert = x => x; exports.undo = x => x');
  const next = fixture(t, 'exports.convert = x => x; exports.undo = async x => x');
  const [row] = (await old.diff(next, { ...call, args: ['x'], inverse: 'undo', equals: 'x' })).cases;
  assert.equal(row.outcome, 'REGRESSION');
  assert.equal(row.after.inverseReturns, 'promise');
});

runtimeTest('unconstrained calls still await, thenables count as promises and rejections stay call errors', async t => {
  const pkg = fixture(t, `
    exports.convert = x => ({ x, get then() { delete this.then; return function(resolve) { resolve(this.x) } } });
    exports.fail = async () => { throw Error("oops") };
  `);
  assert.equal((await pkg.runtime({ ...call, equals: 2 }, { ...call, returns: 'promise', equals: 2 })).verdict, 'PASSED');
  const failed = await pkg.runtime({ ...call, export: 'fail', returns: 'sync', equals: 2 });
  assert.equal(failed.runtime.checks[0].code, 'CALL_ERROR');
});

runtimeTest('version projection reads only an own string field, even on a class instance', async t => {
  const old = fixture(t, 'exports.convert = () => new class { version = "1.0.0" }');
  const next = fixture(t, 'exports.convert = () => ({ version: 1 })');
  const check = { ...call, project: 'version', equals: '1.0.0' };
  assert.equal((await old.runtime(check)).verdict, 'PASSED');
  assert.equal((await next.runtime(check)).runtime.checks[0].code, 'WRONG_RESULT_SHAPE');
  const [row] = (await old.diff(next, check)).cases;
  assert.equal(row.before.value, '1.0.0');
  assert.equal(row.after.code, 'WRONG_RESULT_SHAPE');
  assert.equal(row.outcome, 'REGRESSION');
});
