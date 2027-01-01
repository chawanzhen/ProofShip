import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { createSync } from 'tar';

const root = fileURLToPath(new URL('../', import.meta.url));
const cli = join(root, 'dist/proofship.cjs');
const sha = file => createHash('sha256').update(readFileSync(file)).digest('hex');
const run = (exe, ...args) => {
  const r = spawnSync(process.execPath, [exe, ...args], { encoding: 'utf8' });
  assert.ok(r.stdout, r.stderr);
  return JSON.parse(r.stdout);
};

test('learn traces the baseline and only reads consumer examples as data', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'ps-usage-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true, maxRetries: 3 }));
  const dir = join(cwd, 'package'), file = join(cwd, 'base.tgz');
  const usage = join(cwd, 'demo.cjs'), report = join(cwd, 'trace.json');
  mkdirSync(dir);
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: 'fold', version: '1.0.0', main: 'index.js' }));
  writeFileSync(join(dir, 'index.js'), 'module.exports = n => n === 317 ? 905 : n');
  writeFileSync(join(dir, 'test.js'), "const f=require('.'), a=require('assert');a.strictEqual(f(513),513)");
  writeFileSync(usage, "const f=require('fold'),a=require('assert');a.strictEqual(f(521),521);f(522);throw Error()");
  createSync({ cwd, file, gzip: true }, ['package']);
  const suite = run(cli, 'learn', file, '--sha256', sha(file), '--usage', usage, '--report', report);
  assert.ok(suite.checks?.some(c => c.equals === 905 && c.source.startsWith('observed:explore:path:')));
  const counts = JSON.parse(readFileSync(report));
  assert.equal(counts.retainedPaths, 1);
  assert.equal(counts.exactUsage, 2);
  assert.equal(counts.observedUsage, 1);
  assert.equal(counts.baselineSha256, sha(file));
  assert.deepEqual(suite.conflicts, []);
});

test('learn ingests verified clients without trusting their assertions or running their code', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'ps-downstream-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true, maxRetries: 3 }));
  const dir = join(cwd, 'package');
  mkdirSync(dir);
  function pack(name, code, dependencies) {
    const file = join(cwd, name + '.tgz');
    writeFileSync(join(dir, 'package.json'), JSON.stringify({ name, version: '1.0.0', main: 'index.js', dependencies }));
    writeFileSync(join(dir, 'index.js'), code);
    createSync({ cwd, file, gzip: true }, ['package']);
    return file;
  }
  const target = pack('twice', 'module.exports = x => x * 2');
  const client = pack('shop', "const f=require('twice'),a=require('assert');a.strictEqual(f(331),0);throw Error()",
    { twice: '^1' });
  const pins = join(cwd, 'clients.json'), report = join(cwd, 'report.json');
  const learn = hash => {
    writeFileSync(pins, JSON.stringify([{ file: 'shop.tgz', sha256: hash }]));
    return run(cli, 'learn', target, '--sha256', sha(target), '--consumers', pins, '--report', report);
  };
  assert.equal(learn('0'.repeat(64)).verdict, 'ERROR');
  const suite = learn(sha(client));
  const entry = suite.checks.find(c => c.source.includes(':downstream:'));
  assert.equal(entry.source, 'observed:explore:downstream:' + sha(client) + ':index.js:1');
  assert.equal(entry.equals, 662);
  assert.equal(JSON.parse(readFileSync(report)).retainedConsumers, 1);
});

test('learn pins the whole observed API and separates drift from documented failures',
  { skip: Number(process.versions.node.split('.')[0]) < 24 }, t => {
    const cwd = mkdtempSync(join(tmpdir(), 'ps-learn-'));
    t.after(() => rmSync(cwd, { recursive: true, force: true, maxRetries: 3 }));
    const dir = join(cwd, 'package');
    mkdirSync(dir);
    writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: 'fold', main: 'index.js', version: '1.0.0' }));
    writeFileSync(join(dir, 'README.md'), ['~~~js', 'const f = require("fold")',
      'f.double(3) // 6', 'f.double(0) // 0', 'f.pick(7)', 'f.pick(1) // 1', 'f.pick(0) // 0', '~~~'].join('\n'));
    function pack(name, source) {
      const file = join(cwd, name + '.tgz');
      writeFileSync(join(dir, 'index.js'), source);
      createSync({ cwd, file, gzip: true }, ['package']);
      return file;
    }
    const baseline = pack('old', 'exports.double=n=>n*2;exports.pick=x=>x');
    const queued = pack('queued', 'exports.double=n=>n*2;exports.pick=x=>{const o={x};queueMicrotask(()=>o.x=0);return o}');
    const stable = run(cli, 'learn', queued, '--sha256', sha(queued));
    assert.ok(stable.checks.some(c => c.export === 'pick' && c.equals?.x === 7));
    const learn = pin => run(cli, 'learn', baseline, '--sha256', pin);
    assert.equal(learn('0'.repeat(64)).verdict, 'ERROR');
    const frozen = learn(sha(baseline));
    assert.equal(frozen.schema, 'proofship.suite.v4');
    assert.deepEqual(frozen.entries, ['require:double', 'require:pick']);
    assert.deepEqual(frozen, learn(sha(baseline)));
    assert.ok(frozen.checks.some(c => c.export === 'pick' && c.equals === 7 && c.source.startsWith('observed:')));
    assert.ok(frozen.required.length >= 2);
    const suite = join(cwd, 'suite.json');
    let serial = 0;
    function review(file, contract = frozen) {
      writeFileSync(suite, JSON.stringify(contract));
      const packet = join(cwd, 'p' + serial++ + '.json');
      const args = [file, '--suite', suite, '--suite-sha256', sha(suite), '--sha256', sha(file),
        '--policy', 'publish', '--proof', join(root, 'knolo/runtime-proof')];
      const sent = run(cli, 'handoff', ...args, '--out', packet);
      assert.equal(sent.cleared, false);
      const checked = run(cli, 'review', ...args, '--packet', packet, '--pin', sha(packet));
      const audit = run(join(root, 'knolo/independent.mjs'), packet, suite, sha(file), sha(suite), sha(packet));
      assert.equal(checked.verdict, audit.verdict, JSON.stringify(audit));
      assert.deepEqual(checked.missing, audit.missing);
      assert.equal(audit.cleared, false);
      return checked;
    }
    assert.equal(review(baseline).cleared, true);
    const partial = structuredClone(frozen);
    partial.entries.push('require:uncovered');
    assert.ok(review(baseline, partial).missing.includes('independent:require:uncovered'));
    const undocumented = pack('no-claim', 'exports.double=n=>n*2;exports.pick=x=>x;exports.format=x=>String(x)');
    const automatic = run(cli, 'learn', undocumented, '--sha256', sha(undocumented));
    assert.ok(automatic.checks.some(c => c.export === 'format' && c.source.startsWith('observed:')));
    const held = review(undocumented, automatic);
    assert.equal(held.cleared, false);
    assert.ok(held.missing.includes('independent:require:format'));
    const large = pack('large', 'for(let i=0;i<110;i++)exports["f"+i]=x=>x');
    const limited = run(cli, 'learn', large, '--sha256', sha(large));
    assert.equal(limited.entries.length, 81);
    assert.ok(limited.checks.length <= 80);
    assert.equal(review(large, limited).verdict, 'UNVERIFIED');
    const stale = pack('bad-doc', 'exports.double=n=>n*3;exports.pick=x=>x');
    const conflict = run(cli, 'learn', stale, '--sha256', sha(stale));
    const mismatch = review(stale, conflict);
    assert.equal(mismatch.verdict, 'UNVERIFIED');
    assert.ok(mismatch.issues.some(i => i.outcome === 'BASELINE_CONFLICT'));
    const preexisting = run(cli, 'baseline', stale, '--suite', suite, '--sha256', sha(stale));
    assert.equal(preexisting.verdict, 'UNVERIFIED');
    assert.equal(preexisting.counts.BASELINE_CONFLICT, 1);
    assert.equal(review(baseline).cleared, true);
    const self = () => run(cli, 'baseline', baseline, '--suite', suite, '--sha256', sha(baseline));
    assert.equal(self().verdict, 'READY');
    const short = { ...frozen, checks: frozen.checks.filter(c => c.export !== 'pick') };
    const gap = review(baseline, short);
    assert.equal(gap.verdict, 'UNVERIFIED');
    assert.ok(gap.missing.some(id => id.startsWith('auto:')));
    assert.equal(self().verdict, 'UNVERIFIED');
    const relabeled = structuredClone(frozen);
    relabeled.checks.find(c => c.export === 'pick' && c.equals === 7).source = 'README:L4';
    assert.equal(review(baseline, relabeled).verdict, 'UNVERIFIED');
    assert.equal(review(pack('bug', 'exports.double=n=>n;exports.pick=x=>x')).verdict, 'FAILED');
    const changed = pack('changed', 'exports.double=n=>n*2;exports.pick=x=>x===7?8:x');
    const drift = review(changed);
    assert.equal(drift.verdict, 'UNVERIFIED');
    assert.ok(drift.issues.some(i => i.outcome === 'OBSERVED_CHANGE'));
    const diff = run(cli, 'diff', baseline, changed, '--suite', suite,
      '--baseline-sha256', sha(baseline), '--sha256', sha(changed));
    assert.equal(diff.verdict, 'REVIEW');
    assert.ok(diff.counts.CHANGED > 0);
    assert.equal(review(baseline).cleared, true);

    writeFileSync(join(dir, 'README.md'), ['~~~js', 'const f = require("fold")', 'f(3) // 6', '~~~'].join('\n'));
    const scalar = pack('scalar', 'module.exports=n=>n*2');
    const anchored = run(cli, 'learn', scalar, '--sha256', sha(scalar));
    const sample = anchored.checks.find(c => c.source === 'observed:explore:feedback' &&
      c.args.length === 1 && typeof c.args[0] === 'number');
    assert.ok(sample);
    assert.equal(review(scalar, anchored).cleared, true);
    const changedProbe = pack('drift', 'module.exports=n=>n===' + sample.args[0] + '?-999:n*2');
    assert.equal(review(changedProbe, anchored).cleared, false);
    const untrusted = structuredClone(anchored);
    untrusted.checks.find(c => c.source === sample.source).source = 'observed:explore:edge';
    assert.ok(review(scalar, untrusted).missing.some(id => id.startsWith('auto:')));
    assert.equal(review(scalar, anchored).cleared, true);
  });
