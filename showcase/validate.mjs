// Check the relationships this report explains before bundling its data.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

export const report = JSON.parse(readFileSync(new URL('./data.json', import.meta.url), 'utf8'));
const [old, limited, current, repack] = report.cases;
assert.deepEqual(report.cases.map(c => c.id), ['stale', 'untested', 'fixed', 'repacked']);
assert.equal(new Set(report.cases.map(c => c.sourceSha256)).size, 1);
assert.equal(new Set(report.cases.map(c => c.expectedPayloadSha256)).size, 1);
assert.equal(limited.archiveSha256, current.archiveSha256);
assert.notEqual(repack.archiveSha256, current.archiveSha256);
assert.deepEqual(old.changes.map(c => c.path), ['index.html']);
assert.equal(report.expectedMs - old.observedMs, 450);
assert.equal(report.sourceTests, 12);
for (const c of report.cases) {
  assert.equal(c.actualPayloadSha256 === c.expectedPayloadSha256, c !== old);
  if (c !== old) assert.equal(c.observedMs, report.expectedMs);
  assert.equal(c.checks.source, 'PASS');
  assert.equal(c.checks.artifact, c === limited ? 'MISSING' : 'PASS');
  assert.equal(c.results.preview.verdict, c === old ? 'MISMATCH' : 'PASS');
  assert.equal(c.results.release.verdict,
    c === old ? 'MISMATCH' : c === limited ? 'UNVERIFIED' : 'PASS');
}
assert.notEqual(report.policies.preview.receiptId, report.policies.release.receiptId);
assert.equal(report.policies.preview.sha256, report.policies.release.sha256);
