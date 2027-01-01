import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';

const path = name => new URL('../' + name, import.meta.url);
const read = name => JSON.parse(readFileSync(path(name)));
const evidence = name => read('examples/handoff/evidence/' + name + '.json');
const { publish } = read('knolo/runtime-proof/verification.json');
const policy = publish.policy;
const negative = evidence('control/negative');
const controls = ['clean', 'smokeReceiptForPublish', 'swappedReceipt'].map(name => negative[name].verdict);
assert.deepEqual(controls, ['PASSED', 'MISMATCH', 'ERROR']);
const demos = [];
for (const [original, repair, rule] of [['olive', 'maple', 'keep-line'], ['cedar', 'spruce', 'blank-line']]) {
  const { name, version } = evidence('summary')[original];
  const { check } = policy.required.find(c => c.package === name && c.id === rule);
  const stages = [original + '-gap', original, repair].map((id, i) => {
    const packet = evidence('send/' + id + '.packet');
    const review = evidence('review/' + id);
    const row = packet.cases.find(({ check: { source, ...call } }) => isDeepStrictEqual(call, check));
    assert.equal(review.verdict, ['UNVERIFIED', 'FAILED', 'PASSED'][i]);
    assert.equal(review.policy.receiptId, policy.receiptId);
    assert.deepEqual(review.missing, i ? [] : [rule]);
    assert.equal(row?.outcome, [undefined, 'WRONG_RESULT', 'PASS'][i]);
    if (row) assert.equal(row.observations[0].value, row.observations[1].value);
    const expected = packet.cases.filter(c => Object.hasOwn(c.check, 'equals')).length;
    return {
      id, expected, actual: row?.observations[0].value, errors: review.issues.length,
      verdict: review.verdict, candidate: review.candidateSha256, suite: review.suiteSha256,
      packet: review.packetSha256,
    };
  });
  assert.equal(stages[0].candidate, stages[1].candidate);
  assert.equal(stages[1].suite, stages[2].suite);
  demos.push({ name, version, rule, check, stages });
}
assert.equal(negative.clean.packetSha256, demos[0].stages[2].packet);
const data = { demos, publish: publish.verify, controls, rule: policy.ruleText };
const page = path('index.html');
const text = readFileSync(page, 'utf8');
const marker = /(<script type="application\/json" id="records">)[\s\S]*?(<\/script>)/;
assert.ok(marker.test(text));
const next = text.replace(marker, (_, open, close) =>
  open + JSON.stringify(data).replaceAll('<', '\\u003c') + close);
if (process.argv[2] === '--write') writeFileSync(page, next);
else assert.ok(text === next, 'index.html does not match the recorded decisions');
