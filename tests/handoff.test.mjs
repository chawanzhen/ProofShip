import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { createSync } from 'tar';

const node24 = Number(process.versions.node.split('.')[0]) >= 24 ? test : test.skip;
const root = fileURLToPath(new URL('../', import.meta.url));
const cli = join(root, 'dist/proofship.cjs');
const proof = join(root, 'knolo/runtime-proof');
const sha = file => createHash('sha256').update(readFileSync(file)).digest('hex');

function fixture(t, { wrong = false, expectation = true, source = 'exports.id = x => x' } = {}) {
  const cwd = mkdtempSync(join(tmpdir(), 'proofship-review-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true, maxRetries: 3 }));
  const dir = join(cwd, 'package');
  mkdirSync(dir);
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: 'lookup', version: '2.0.0', main: 'index.js' }));
  writeFileSync(join(dir, 'index.js'), source);
  const file = join(cwd, 'lookup.tgz');
  createSync({ cwd, file, gzip: true }, ['package']);
  const suite = join(cwd, 'suite.json');
  const packet = join(cwd, 'packet.json');
  const check = { mode: 'require', export: 'id', args: [3], source: 'README:L4' };
  if (expectation) check.equals = wrong ? 4 : 3;
  writeFileSync(suite, JSON.stringify({ schema: 'proofship.suite.v1', package: 'lookup',
    baselineSha256: 'b'.repeat(64), checks: [check] }));
  const base = [file, '--suite', suite, '--suite-sha256', sha(suite), '--sha256', sha(file)];
  function invoke(verb, options, status, profile = 'publish', folder = proof) {
    const r = spawnSync(process.execPath, [cli, verb, ...base, '--proof', folder, '--policy', profile, ...options],
      { cwd, encoding: 'utf8' });
    assert.equal(r.status, status, r.stdout + r.stderr);
    return JSON.parse(r.stdout);
  }
  const send = (code, profile) => invoke('handoff', ['--out', packet], code, profile);
  const review = (code, profile, folder) => invoke('review', ['--packet', packet, '--pin', sha(packet)], code, profile, folder);
  function action(extra = {}) {
    const output = join(cwd, 'output.txt');
    const env = { ...process.env, GITHUB_ACTIONS: 'true', GITHUB_OUTPUT: output, INPUT_ARCHIVE: file,
      INPUT_EXPECTED_SHA256: sha(file), INPUT_SUITE: suite, INPUT_SUITE_SHA256: sha(suite),
      INPUT_KNOLO_PROOF: proof, INPUT_PACKET: packet, INPUT_PACKET_SHA256: sha(packet), ...extra };
    const r = spawnSync(process.execPath, [cli], { cwd, env, encoding: 'utf8' });
    return { status: r.status, outputs: readFileSync(output, 'utf8').trim().split('\n').slice(-8), log: r.stdout };
  }
  return { cwd, suite, file, packet, send, review, invoke, action };
}

node24('published behavior requires a fresh review and an independent hash of every input', t => {
  const { packet, send, review, invoke, action, suite } = fixture(t);
  const producer = send(0);
  assert.equal(producer.verdict, 'HANDOFF');
  assert.equal(producer.packetSha256, sha(packet));
  assert.equal(producer.risk.level, 'READY');
  const verified = review(0);
  assert.equal(verified.verdict, 'PASSED');
  assert.equal(verified.risk.level, 'CLEAR');
  assert.equal(Object.hasOwn(JSON.parse(readFileSync(packet)), 'risk'), false);
  const report = action();
  assert.deepEqual(report.outputs.slice(0, 5), ['stage=review', 'profile=publish', 'cleared=true',
    'packet-sha256=' + sha(packet), 'verdict=PASSED']);
  assert.doesNotMatch(report.log, /No paths checked/);
  assert.notEqual(action({ INPUT_PACKET_SHA256: 'disabled' }).status, 0);
  assert.notEqual(action({ INPUT_RUNTIME_CONTRACT: 'contract' }).status, 0);
  const prior = sha(packet);
  send(2);
  assert.equal(sha(packet), prior);
  writeFileSync(packet, JSON.stringify({ ...JSON.parse(readFileSync(packet)), unexpected: true }));
  assert.equal(invoke('review', ['--packet', packet, '--pin', prior], 1).verdict, 'MISMATCH');
  assert.equal(review(1).verdict, 'MISMATCH');
  writeFileSync(suite, readFileSync(suite, 'utf8') + '\n');
  assert.equal(review(1).verdict, 'MISMATCH');
});

node24('publication blocks a wrong value on both sides, even when a sender rewrites its decision', t => {
  const { packet, send, review, action } = fixture(t, { wrong: true });
  assert.equal(send(1).verdict, 'FAILED');
  const rejected = review(1);
  assert.equal(rejected.verdict, 'FAILED');
  assert.equal(rejected.risk.level, 'BLOCK');
  assert.equal(action().status, 1);
  const text = readFileSync(packet, 'utf8');
  assert.match(text, /FAILED/);
  writeFileSync(packet, text.replace('FAILED', 'PASSED'));
  assert.equal(review(1).verdict, 'MISMATCH');
});

node24('Knolo changes the threshold for the same observation and rejects a valid receipt for the wrong profile', t => {
  const a = fixture(t, { expectation: false });
  assert.equal(a.send(3).verdict, 'UNVERIFIED');
  const result = a.review(3);
  assert.equal(result.verdict, 'UNVERIFIED');
  assert.deepEqual(result.missing, ['entry:require:id']);
  assert.equal(result.cleared, false);
  const other = join(a.cwd, 'other');
  cpSync(proof, other, { recursive: true });
  cpSync(join(other, 'smoke.json'), join(other, 'publish.json'));
  assert.equal(a.review(2, 'publish', other).verdict, 'ERROR');
  const b = fixture(t, { expectation: false });
  assert.equal(b.send(0, 'smoke').verdict, 'HANDOFF');
  assert.equal(b.review(0, 'smoke').verdict, 'SMOKE_PASSED');
  assert.notEqual(b.action().status, 0);
});

node24('missing proof or an unapproved suite never yields a transferable decision', t => {
  const f = fixture(t);
  assert.equal(f.invoke('handoff', ['--out', f.packet], 2, 'publish', join(f.cwd, 'absent')).verdict, 'ERROR');
  writeFileSync(f.suite, readFileSync(f.suite, 'utf8') + '\n');
  assert.equal(f.send(1).verdict, 'MISMATCH');
  assert.equal(existsSync(f.packet), false);
});
