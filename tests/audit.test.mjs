import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));

test('the offline audit rejects drift in saved handoff evidence', async t => {
  const dir = mkdtempSync(join(root, '.proofship-audit-'));
  t.after(() => rmSync(dir, { recursive: true, force: true, maxRetries: 3 }));
  const demo = join(dir, 'handoff');
  cpSync(join(root, 'examples/handoff'), demo, { recursive: true });
  function audit(exit) {
    const run = spawnSync(process.execPath, [join(demo, 'verify.mjs')], { encoding: 'utf8', windowsHide: true });
    assert.equal(run.status, exit, run.stdout + run.stderr);
    if (exit) assert.match(run.stderr, /AssertionError/);
  }
  audit(0);
  const edits = [
    ['web violations', 'index.html', html => html.replace(/"violations":\d+/, '"violations":99')],
    ['web policy', 'index.html', html => html.replace(/"minCalls":\d+/, '"minCalls":99')],
    ['web permission', 'index.html', html => html.replace('result.cleared === true', 'true')],
    ['wrong Action packet', 'review/maple.action.json', d => d.outputs['packet-sha256'] = '0'.repeat(64)],
    ['fake clearance', 'review/cedar-gap.action.json', d => d.outputs.cleared = 'true'],
    ['missing gap', 'review/olive-gap.json', d => d.missing = []],
    ['summary verdict', 'summary.json', d => d.olive.review = 'PASSED'],
    ['summary issue', 'summary.json', d => d.olive.issue.caseIndex++],
    ['sender coverage', 'send/olive.json', d => d.coverage.calls++],
    ['review coverage', 'review/olive.json', d => d.coverage.expected++],
    ['sender packet', 'send/maple.json', d => d.packetSha256 = '0'.repeat(64)],
    ['review packet', 'review/maple.json', d => d.packetSha256 = '0'.repeat(64)],
    ['sender stage', 'send/maple.json', d => d.stage = 'review'],
    ['review issues', 'review/olive.json', d => d.issues.pop()],
    ['duplicate decision', 'review/assessment.json', d => d.push(d[0])],
    ['extra transfer', 'transfer.json', d => d['extra.packet.json'] = d['olive.packet.json']],
    ['replace clean', 'control/negative.json', d => { delete d.clean; d.extra = d.oldPin; }],
    ['wrong control exit', 'control/negative.json', d => d.oldPin.exit = 2],
    ['candidate digest', 'review/olive.json', d => d.candidateSha256 = '0'.repeat(64)],
  ];
  for (const [label, file, edit] of edits) {
    await t.test(label, sub => {
      const web = file === 'index.html';
      const path = join(demo, web ? file : 'evidence/' + file);
      const original = readFileSync(path, 'utf8');
      sub.after(() => writeFileSync(path, original));
      const value = web ? original : JSON.parse(original);
      const replacement = edit(value);
      const changed = web ? replacement : JSON.stringify(value);
      assert.notEqual(changed, web ? original : JSON.stringify(JSON.parse(original)));
      writeFileSync(path, changed);
      audit(1);
    });
  }
  audit(0);
});
