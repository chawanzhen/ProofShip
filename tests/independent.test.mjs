import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { independentlyReview } from '../knolo/independent.mjs';

const knolo = fileURLToPath(new URL('../knolo/', import.meta.url));
const proof = join(knolo, 'runtime-proof');
const { receipt } = JSON.parse(readFileSync(join(proof, 'publish.json')));
const source = readFileSync(join(knolo, 'runtime-rules/publish/SKILL.md'), 'utf8');
const { schema, ...rule } = JSON.parse(source.split('\n').find(line => line.startsWith('{')));
const policy = { ...rule, ...JSON.parse(readFileSync(join(proof, 'pin.json'))),
  query: receipt.query, receiptId: receipt.receiptId, objectId: receipt.returned[0].objectId };
const ok = value => ({ status: 'PASS', returns: 'sync', value });
const call = { mode: 'require', args: [], equals: null, source: 'example' };
const row = (check, result, outcome = 'PASS') => ({ check, observations: [result, result], outcome });
const pass = () => row(call, ok(null));
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

function fixture(t, cases = [pass()], name = 'sample') {
  const dir = mkdtempSync(join(tmpdir(), 'proofship-independent-'));
  t.after(() => rmSync(dir, { recursive: true, force: true, maxRetries: 3 }));
  const packet = join(dir, 'packet.json');
  const suite = join(dir, 'suite.json');
  const candidateSha = 'a'.repeat(64);
  const baselineSha256 = 'b'.repeat(64);
  const bytes = JSON.stringify({ schema: 'proofship.suite.v1', package: name, baselineSha256,
    checks: cases.map(c => c.check) });
  writeFileSync(suite, bytes);
  const suiteSha = digest(bytes);
  const body = { schema: 'proofship.handoff.v1', identity: { node: 'v24.15.0', platform: 'linux', arch: 'x64',
    package: { name, version: '1.0.0' }, candidateSha256: candidateSha, suiteSha256: suiteSha,
    baselineSha256, policy }, runs: 2, coverage: { calls: 1, expected: 1 }, cases, missing: [], verdict: 'HANDOFF' };
  function save(changes = {}) {
    const text = JSON.stringify({ ...body, ...changes }) + '\n';
    writeFileSync(packet, text);
    return { packet, suite, candidateSha, suiteSha, packetSha: digest(text) };
  }
  function run(args, code) {
    const r = spawnSync(process.execPath, [join(knolo, 'independent.mjs'), packet, suite, candidateSha,
      suiteSha, args.packetSha, ...(args.proofDir ? [args.proofDir] : [])], { encoding: 'utf8', cwd: dir });
    assert.equal(r.status, code, r.stdout + r.stderr);
    const result = JSON.parse(r.stdout);
    assert.equal(result.cleared, false);
    assert.equal(result.executed, false);
    return result;
  }
  return { dir, save, run, body };
}

test('offline decisions never claim a fresh execution or grant clearance', t => {
  const { save, run } = fixture(t, [pass(), row({ mode: 'import', source: 'root' }, { status: 'PASS' })]);
  assert.equal(run(save(), 0).verdict, 'PASSED');
  assert.equal(run({ ...save(), packetSha: '0'.repeat(64) }, 2).verdict, 'ERROR');
  const fail = fixture(t, [row(call, ok(1), 'WRONG_RESULT')]);
  assert.equal(fail.run(fail.save({ coverage: { calls: 0, expected: 0 }, verdict: 'FAILED',
    message: 'A stable result differs from the approved suite.' }), 1).verdict, 'FAILED');
});

test('only an exact value on the same called mode and export covers an entry', t => {
  const checks = [pass(), row({ mode: 'require', args: [2], source: 'same entry' }, ok(2)),
    row({ mode: 'import', export: 'default', args: [], source: 'another' }, ok(null)),
    row({ mode: 'require', export: 'default', args: [], source: 'third' }, ok(null))];
  const { save, run } = fixture(t, checks);
  const missing = ['entry:import:default', 'entry:require:default'];
  const gap = { verdict: 'UNVERIFIED', coverage: { calls: 4, expected: 1 }, missing,
    message: 'Required behavior is missing.' };
  assert.deepEqual(run(save(gap), 3).missing, missing);
  assert.throws(() => independentlyReview(save({ ...gap, missing: missing.toReversed() })));
  assert.throws(() => independentlyReview(save({ coverage: gap.coverage })));
});

test('every matching package requirement binds the complete check except source', t => {
  const name = policy.required[0].package;
  const rules = policy.required.filter(r => r.package === name);
  const cases = rules.map(({ check }) => row({ ...check, source: 'new label' },
    { ...ok(check.equals), returns: check.returns ?? 'sync' }));
  const coverage = { calls: cases.length, expected: cases.length };
  assert.equal(independentlyReview(fixture(t, cases, name).save({ coverage })).verdict, 'PASSED');
  cases[0].check.source = rules[0].id;
  cases[0].check.returns = 'sync';
  assert.throws(() => independentlyReview(fixture(t, cases, name).save({ coverage })));
  delete cases[0].check.returns;
  cases[0].check.args = [...cases[0].check.args, 'different input'];
  const { save } = fixture(t, cases, name);
  assert.throws(() => independentlyReview(save({ coverage })));
  const missing = [rules[0].id];
  assert.deepEqual(independentlyReview(save({ coverage, verdict: 'UNVERIFIED', missing,
    message: 'Required behavior is missing.' })).missing, missing);
});

test('entry names cannot mask each other or missing package checks', t => {
  const plain = { mode: 'require', args: [], source: 'keep-line' };
  const checks = [plain, { ...plain, export: '<module>' }, { ...plain, export: '%3Cmodule>' }, plain];
  const { save } = fixture(t, checks.map(check => row(check, ok(false))), 'strip-comments');
  const missing = ['entry:require:%253Cmodule>', 'entry:require:%3Cmodule>', 'entry:require:<module>',
    'keep-line', 'strip-block'];
  const result = independentlyReview(save({ coverage: { calls: 4, expected: 0 }, missing,
    verdict: 'UNVERIFIED', message: 'Required behavior is missing.' }));
  assert.deepEqual(result.missing, missing);
});

test('argument aliases require equal objects and ordered direct references', t => {
  const review = (aliases, args = [{ a: 1 }, { a: 1 }, { a: 1 }]) =>
    independentlyReview(fixture(t, [row({ ...call, args, aliases }, ok(null))]).save());
  assert.equal(review([[1, 0], [2, 0]]).verdict, 'PASSED');
  assert.equal(review([[1, 0]], [[], []]).verdict, 'PASSED');
  for (const aliases of [null, '', [], [[]], [[3, 0]], [[1, -1]], [[0, 1]], [[1, 1]], [[1, 0], [2, 1]],
    [[1, 0], [1, 0]], [[2, 0], [1, 0]], [['1', 0]]]) assert.throws(() => review(aliases));
  for (const args of [[{}, { x: 0 }], [null, null], [2, 2]]) assert.throws(() => review([[1, 0]], args));
});

test('zero consumers or a load alone never prove a successful call', t => {
  const coverage = { calls: 0, expected: 0 };
  const skip = fixture(t, [{ check: call, observations: [], outcome: 'INCOMPLETE' }]);
  const held = skip.save({ runs: 0, coverage, verdict: 'UNVERIFIED', message: 'Runtime checks require Node 24+.' });
  assert.equal(independentlyReview(held).verdict, 'UNVERIFIED');
  assert.throws(() => independentlyReview(skip.save({ runs: 0, coverage })));
  const load = fixture(t, [row({ mode: 'require', source: 'root' }, { status: 'PASS' })]);
  assert.equal(independentlyReview(load.save({ coverage, verdict: 'UNVERIFIED',
    message: 'Insufficient calls or expected values for this policy.' })).verdict, 'UNVERIFIED');
});

test('stable wrong return kind outranks instability, incomplete calls and gaps', t => {
  const unstable = { check: call, observations: [ok(null), ok(false)], outcome: 'UNSTABLE' };
  const incomplete = row(call, { status: 'FAIL', code: 'CALL_ERROR' }, 'INCOMPLETE');
  const wrong = row({ ...call, returns: 'promise' }, ok(null), 'WRONG_RETURN_KIND');
  const coverage = { calls: 0, expected: 0 };
  const hold = fixture(t, [unstable, incomplete], policy.required[0].package);
  const result = independentlyReview(hold.save({ coverage, verdict: 'UNVERIFIED',
    message: 'Incomplete or unstable observations.' }));
  assert.equal(result.verdict, 'UNVERIFIED');
  assert.deepEqual(result.missing, []);
  const fail = fixture(t, [unstable, incomplete, wrong], policy.required[0].package);
  assert.equal(independentlyReview(fail.save({ coverage, verdict: 'FAILED',
    message: 'A stable result differs from the approved suite.' })).verdict, 'FAILED');
});

test('a new packet pin does not authorize inconsistent observations, rules or summaries', t => {
  const { body, save } = fixture(t);
  const { identity, cases } = body;
  for (const changes of [
    { verdict: 'PASSED' }, { coverage: { calls: 2, expected: 1 } }, { runs: 1 }, { cases: [] },
    { identity: { ...identity, policy: { ...policy, required: [] } } },
    { identity: { ...identity, policy: { ...policy, profile: 'smoke' } } },
    { identity: { ...identity, baselineSha256: '0'.repeat(64) } },
    { cases: [row({ ...call, source: 'forged' }, ok(null))] },
    { cases: [row(call, ok(false))] }, { cases: [row(call, { status: 'PASS' })] },
    { cases: [{ ...cases[0], observations: [ok(null)] }] }, { cases: [row(call, ok(null), 'INCOMPLETE')] },
  ]) assert.throws(() => independentlyReview(save(changes)));
  const good = save();
  for (const key of ['suiteSha', 'packetSha', 'candidateSha'])
    assert.throws(() => independentlyReview({ ...good, [key]: '0'.repeat(64) }));
  writeFileSync(good.suite, '\n', { flag: 'a' });
  assert.throws(() => independentlyReview(good));
});

test('a smoke receipt or a replacement image cannot authorize publication', t => {
  const { dir, save } = fixture(t);
  const args = { ...save(), proofDir: dir };
  for (const file of ['pin.json', 'rules.v5', 'publish.json']) copyFileSync(join(proof, file), join(dir, file));
  assert.equal(independentlyReview(args).verdict, 'PASSED');
  copyFileSync(join(proof, 'smoke.json'), join(dir, 'publish.json'));
  assert.throws(() => independentlyReview(args));
  copyFileSync(join(proof, 'publish.json'), join(dir, 'publish.json'));
  writeFileSync(join(dir, 'rules.v5'), '!', { flag: 'a' });
  assert.throws(() => independentlyReview(args));
});
