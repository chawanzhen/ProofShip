import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { read, root } from '../knolo/local.mjs';
import { runtimePack, verifyProof } from '../knolo/verify.mjs';

assert.equal(process.argv.length, 2, 'Run node scripts/judge.mjs without arguments.');
console.log('Knolo receipt verify + cite against the pinned images');
for (const [folder, pack] of [['proof'], ['runtime-proof', runtimePack]]) {
  const dir = join(root, folder);
  const results = await verifyProof(dir, pack);
  assert.deepEqual(results, read(join(dir, 'verification.json')), folder + '/verification.json differs');
  for (const { policy, verify, cite } of Object.values(results)) {
    const checks = policy.runs
      ? `runs=${policy.runs} minExpected=${policy.minExpected} namedChecks=${policy.required.length}`
      : policy.required.join(' + ');
    console.log(policy.profile, verify.receiptId, cite.bundleSha256.slice(0, 19) + '...', checks);
  }
}

console.log('\nSaved ProofShip 0.9.0 handoffs. Expect FAILED for originals, PASSED for local repairs, UNVERIFIED for gaps.');
await import('../examples/handoff/verify.mjs');
console.log('Changed packet rejected even with a new digest. Independent review checks consistency and grants no clearance.');
await import('./entry-data.mjs');

const scratch = mkdtempSync(join(tmpdir(), 'proofship-judge-'));
try {
  const out = join(scratch, 'fresh');
  execFileSync(process.execPath, [join(root, 'build.mjs'), '--runtime', out], {
    stdio: ['ignore', 'ignore', 'inherit'], windowsHide: true, timeout: 90000,
  });
  assert.deepEqual(read(join(out, 'pin.json')), read(join(root, 'runtime-proof/pin.json')));
  const fresh = read(join(out, 'verification.json'));
  const saved = read(join(root, 'runtime-proof/verification.json'));
  for (const name of ['smoke', 'publish']) {
    const { receiptId, ...policy } = fresh[name].policy;
    assert.notEqual(receiptId, saved[name].policy.receiptId);
    assert.deepEqual({ ...policy, receiptId: saved[name].policy.receiptId }, saved[name].policy);
    console.log('Fresh MCP query', name, receiptId);
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
console.log('PASS  4 saved receipts, 7 saved scenarios, 2 fresh MCP queries. No release authorized.');
