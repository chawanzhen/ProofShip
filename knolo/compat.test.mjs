import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { root, read } from './local.mjs';
import { browserPolicy } from './compat-browser.mjs';
import { loadCompatPolicy } from './compat-policy.mjs';
import { decision, evaluate } from './compat-engine.mjs';

const dir = join(root, 'compat-proof');
const policy = await loadCompatPolicy('compat', dir);
const image = new Uint8Array(readFileSync(join(dir, 'rules.v5')));
const receipt = read(join(dir, 'compat.json'));
const input = readFileSync(join(root, '../lab/trace-core-6.2.6.json'), 'utf8');

test('the browser and CLI retrieve the same complete compatibility rule', async () => {
  assert.deepEqual(await browserPolicy(image, receipt), policy);
  const changed = image.slice();
  changed[3] ^= 1;
  await assert.rejects(browserPolicy(changed, receipt), /Wrong policy image/);
  await assert.rejects(browserPolicy(image, read(join(root, 'runtime-proof/publish.json'))));
  await assert.rejects(evaluate(policy, input + ' '), /fixture digest/);
});

test('missing or conflicting evidence never clears a candidate', () => {
  const pass = { ok: true, code: 'OK' };
  const fail = { ok: false, code: 'CORTEX_RECEIPT_MISMATCH' };
  assert.equal(decision(policy, [pass], true, true), 'UNVERIFIED');
  assert.equal(decision(policy, [pass, fail], true, true), 'UNVERIFIED');
  assert.equal(decision(policy, [pass, pass], undefined, true), 'UNVERIFIED');
  assert.equal(decision(policy, [pass, pass], false, true), 'BLOCK');
  assert.equal(decision(policy, [pass, pass], true, false), 'BLOCK');
  assert.equal(decision(policy, [pass, pass], true, true), 'PASS');
});

for (const fixture of ['upstream', 'fresh']) {
  test(fixture + ' reproduces the historical failure and rejects changed questions', async () => {
    const original = await evaluate(policy, input, undefined, fixture);
    assert.deepEqual(original.rows.map(r => r.verdict), ['PASS', 'BLOCK', 'PASS']);
    assert(original.rows[1].runs.every(r => r.code === 'CORTEX_RECEIPT_MISMATCH'));
    for (const row of original.rows) {
      assert(row.selfPassed && row.controlRejected);
      assert.equal(row.controls.length, 2);
      assert.equal(row.runs.length, 2);
    }
    const changed = await evaluate(policy, input, original.question + '?', fixture);
    assert.equal(changed.sha256, original.sha256);
    assert(changed.rows.every(r => r.verdict === 'BLOCK' &&
      r.runs.every(run => run.code === 'CORTEX_ROOT_MISMATCH')));
  });
}
