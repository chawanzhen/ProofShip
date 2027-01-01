import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { root, read } from '../knolo/local.mjs';
import { compatPack, verifyProof } from '../knolo/verify.mjs';
import { evaluate } from '../knolo/compat-engine.mjs';

const args = process.argv.slice(2);
const versions = ['6.2.6', '6.2.7', '6.2.8'];
if (args.length && (args.length !== 2 || args[0] !== '--candidate' || !versions.includes(args[1]))) {
  console.error('Usage: node scripts/compat.mjs [--candidate 6.2.6|6.2.7|6.2.8]');
  process.exit(2);
}
for (const v of versions) {
  const pkg = read(join(root, 'node_modules', 'core' + v.replaceAll('.', ''), 'package.json'));
  assert.equal(pkg.name, '@knolo/core');
  assert.equal(pkg.version, v);
}

const saved = join(root, 'compat-proof');
const recorded = await verifyProof(saved, compatPack);
assert.deepEqual(recorded, read(join(saved, 'verification.json')));
const scratch = mkdtempSync(join(tmpdir(), 'proofship-compat-'));
try {
  const out = join(scratch, 'probe');
  execFileSync(process.execPath, [join(root, 'build.mjs'), '--compat', out], {
    stdio: ['ignore', 'ignore', 'inherit'], windowsHide: true, timeout: 90000,
  });
  const { compat: { policy } } = read(join(out, 'verification.json'));
  const old = recorded.compat.policy;
  assert.notEqual(policy.receiptId, old.receiptId);
  assert.deepEqual({ ...policy, receiptId: old.receiptId }, old);
  console.log('Fresh MCP rule:', policy.query, policy.receiptId, policy.sha256);
  const text = readFileSync(new URL('../lab/trace-core-6.2.6.json', import.meta.url), 'utf8');
  const reports = [];
  for (const sample of ['upstream', 'fresh']) {
    const report = await evaluate(policy, text, undefined, sample);
    reports.push(report);
    console.log(sample, JSON.stringify(report.original), report.sha256);
    for (const r of report.rows) {
      console.log(r.version, 'self=' + r.selfPassed, 'controlRejected=' + r.controlRejected,
        r.runs.map(v => v.code).join(' / '), r.verdict);
    }
  }
  if (args.length) {
    const rows = reports.map(r => r.rows.find(row => row.version === args[1]));
    const verdict = rows.every(r => r.verdict === 'PASS') ? 'PASS' :
      rows.some(r => r.verdict === 'BLOCK') ? 'BLOCK' : 'UNVERIFIED';
    console.log('@knolo/core@' + args[1], verdict);
    process.exitCode = verdict === 'PASS' ? 0 : verdict === 'BLOCK' ? 1 : 2;
  } else {
    for (const { rows } of reports) {
      assert.deepEqual(rows.map(r => r.verdict), ['PASS', 'BLOCK', 'PASS']);
      assert(rows.every(r => r.selfPassed && r.controlRejected));
      assert(rows[1].runs.every(r => !r.ok && r.code === 'CORTEX_RECEIPT_MISMATCH'));
    }
    console.log('PASS  Both examples reproduced the historical regression. No release authorized.');
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
