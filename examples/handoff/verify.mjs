// Offline audit of the saved run. replay.mjs performs a fresh execution separately.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { loadRuntimePolicy } from '../../knolo/runtime-policy.mjs';
import { independentlyReview } from '../../knolo/independent.mjs';

const read = file => readFileSync(new URL(file, import.meta.url));
const json = file => JSON.parse(read(file));
const sha = file => createHash('sha256').update(read(file)).digest('hex');
const data = json('evidence/summary.json');
const pins = json('pins.json');
const approved = json('evidence/approval.json');
const transfer = json('evidence/transfer.json');
const controls = json('evidence/control/negative.json');
const policy = await loadRuntimePolicy('publish', fileURLToPath(new URL('../../knolo/runtime-proof/', import.meta.url)));
const samples = {
  olive: ['strip-comments', false], maple: ['strip-comments', true],
  cedar: ['strip-indent', false], spruce: ['strip-indent', true],
};
const ids = Object.keys(samples).sort();
assert.deepEqual(Object.keys(data).sort(), ids);
assert.deepEqual(Object.keys(approved.cases).sort(), ids);
assert.deepEqual(Object.keys(transfer).sort(), ids.map(id => id + '.packet.json'));
// The archived run used the 0.9.0 executable.
assert.equal(approved.toolSha256, '2a607aab87cd7a07dcdff640be2ea7338a1238d151e7fe53fd93efeb36fb52ec');
for (const file of ['pin.json', 'rules.v5', 'publish.json', 'smoke.json', 'verification.json'])
  assert.equal(sha('../../knolo/runtime-proof/' + file), approved.proof[file], file);

const web = {};
const scenarios = {};
const local = path => fileURLToPath(new URL(path, import.meta.url));
function checkAction(action, review) {
  assert.deepEqual(action, { exit: review.exit, outputs: {
    stage: 'review', profile: 'publish', cleared: String(review.cleared === true),
    'packet-sha256': review.packetSha256 ?? '', verdict: review.verdict,
    sha256: review.candidateSha256 ?? '', 'missing-count': '0', 'skipped-count': '0',
  } });
}

function scenario(id, suite, sender, reviewer, action) {
  const packet = 'evidence/send/' + id + '.packet.json';
  const audit = independentlyReview({
    packet: local(packet), suite: local(suite), candidateSha: reviewer.candidateSha256,
    suiteSha: reviewer.suiteSha256, packetSha: reviewer.packetSha256,
  });
  assert.equal(audit.verdict, reviewer.verdict);
  assert.deepEqual(audit.missing, reviewer.missing);
  assert.equal(audit.cleared, false);
  checkAction(action, reviewer);
  const cases = json(packet).cases;
  const { name, version } = reviewer.package;
  const rows = policy.required.filter(rule => rule.package === name).map(({ id, check }) => {
    const found = cases.find(({ check: { source, ...row } }) => isDeepStrictEqual(row, check));
    return { id, check, present: !!found, actual: found?.observations[0].value };
  });
  return {
    name, version, producer: sender.verdict, review: reviewer.verdict, cleared: reviewer.cleared,
    action: action.outputs.verdict, independent: audit.verdict, missing: audit.missing,
    expected: cases.filter(c => Object.hasOwn(c.check, 'equals')).length,
    violations: reviewer.issues.length, packet: audit.packetSha256, suite: reviewer.suiteSha256, rows,
  };
}

const environment = json('evidence/send/environment.json');
const assessments = {};
for (const role of ['send', 'review']) {
  const env = json('evidence/' + role + '/environment.json');
  assert.equal(env.approvedInputs, sha('evidence/approval.json'));
  assert.equal(env.toolSha256, approved.toolSha256);
  assert.equal(env.exit, 0);
  const rows = json('evidence/' + role + '/assessment.json');
  assert.deepEqual(rows.map(row => row.id).sort(), ids);
  assessments[role] = rows;
}

const schema = 'proofship.handoff.v1';
for (const [id, [name, repaired]] of Object.entries(samples)) {
  const pin = pins[name];
  const candidate = repaired ? pin.repairedSha256 : pin.originalSha256;
  const suite = 'suites/' + name + '.json';
  const contract = json(suite);
  const file = id + '.packet.json';
  const packet = json('evidence/send/' + file);
  const packetSha256 = sha('evidence/send/' + file);
  assert.equal(transfer[file], packetSha256);
  assert.equal(sha(suite), pin.suiteSha256);
  assert.equal(sha('evidence/' + name + '.mjs'), approved.direct[name]);
  assert.equal(contract.package, name);
  assert.equal(contract.baselineSha256, pin.baselineSha256);
  assert.deepEqual(approved.cases[id], { name, expected: candidate, suiteSha256: pin.suiteSha256 });
  assert.equal(packet.schema, schema);
  assert.deepEqual(packet.identity, {
    node: environment.node, platform: environment.os, arch: environment.arch,
    package: { name, version: pin.version }, candidateSha256: candidate,
    suiteSha256: pin.suiteSha256, baselineSha256: pin.baselineSha256, policy,
  });
  assert.equal(packet.runs, policy.runs);
  assert.deepEqual(packet.cases.map(c => c.check), contract.checks);
  const coverage = { calls: 0, expected: 0 };
  const issues = [];
  let expected = 0;
  for (const [i, { check, observations, outcome }] of packet.cases.entries()) {
    assert.equal(observations.length, policy.runs);
    for (const observation of observations) assert.deepEqual(observation, observations[0]);
    assert.equal(observations[0].status, 'PASS');
    if (check.returns) assert.equal(observations[0].returns, check.returns);
    const exact = Object.hasOwn(check, 'equals');
    if (exact) expected++;
    const differs = exact && !isDeepStrictEqual(check.equals, observations[0].value);
    assert.equal(outcome, differs ? 'WRONG_RESULT' : 'PASS');
    if (differs) issues.push({ caseIndex: i + 1, source: check.source, outcome });
    else if (check.args) {
      coverage.calls++;
      if (exact) coverage.expected++;
    }
  }
  assert.deepEqual(packet.coverage, coverage);
  assert.ok(coverage.expected >= policy.minExpected && coverage.calls >= policy.minCalls);
  assert.equal(issues.length === 0, repaired);
  const producer = repaired ? 'HANDOFF' : 'FAILED';
  const review = repaired ? 'PASSED' : 'FAILED';
  const exit = repaired ? 0 : 1;
  assert.equal(packet.verdict, producer);
  const common = {
    schema, packetSha256, profile: policy.profile, ...packet.identity, runs: policy.runs, issues, coverage, exit,
    ...(packet.message && { message: packet.message }),
  };
  assert.deepEqual(packet.missing, []);
  common.missing = [];
  const sender = { ...common, stage: 'handoff', cleared: false, verdict: producer };
  const reviewer = { ...common, stage: 'review', cleared: repaired, verdict: review };
  assert.deepEqual(json('evidence/send/' + id + '.json'), sender, id + ' sender report');
  assert.deepEqual(json('evidence/review/' + id + '.json'), reviewer, id + ' review report');
  if (id === 'maple') assert.deepEqual(controls.clean, reviewer, 'Invalid clean control');
  for (const role of ['send', 'review']) {
    const decision = assessments[role].find(r => r.id === id);
    assert.equal(decision.packetSha256, packetSha256);
    assert.equal(decision.decision, repaired ? (role === 'send' ? 'FOR_REVIEW' : 'CLEAR') : 'HOLD');
  }

  const action = json('evidence/review/' + id + '.action.json');
  scenarios[id] = scenario(id, suite, sender, reviewer, action);
  const direct = json('evidence/review/' + id + '.direct.json');
  assert.equal(direct.exit, exit);
  assert.equal(direct.expected === direct.actual, repaired);
  assert.deepEqual(data[id], {
    name, version: pin.version, repaired, checks: contract.checks.length, expected, violations: issues.length,
    candidate, suite: pin.suiteSha256, packet: packetSha256, producer, review, action: review,
    direct, issue: issues[0] ?? null,
  }, id + ' summary');
  web[id] = { ...data[id], actionExit: action.exit };
  console.log(id, name, review, issues.length, 'mismatches in', expected, 'expectations');
}

const exits = {
  clean: 0, oldPin: 1, otherCandidate: 1, changedPacketNewPin: 1, smokeReceiptForPublish: 1,
  swappedReceipt: 2, noReceipt: 2, changedImage: 2,
};
assert.deepEqual(Object.keys(controls).sort(), Object.keys(exits).sort());
for (const [name, exit] of Object.entries(exits)) {
  assert.equal(controls[name].schema, schema);
  assert.equal(controls[name].exit, exit, name);
  assert.equal(controls[name].verdict, ['PASSED', 'MISMATCH', 'ERROR'][exit], name);
}

const gaps = json('evidence/gaps.json');
assert.deepEqual(Object.keys(gaps).sort(), ['cedar-gap', 'olive-gap']);
for (const [id, omitted] of [['olive-gap', 'keep-line'], ['cedar-gap', 'blank-line']]) {
  const row = data[id.split('-')[0]];
  const suite = 'suites/' + row.name + '-gap.json';
  const { packet, suite: suiteSha256 } = gaps[id];
  const body = json('evidence/send/' + id + '.packet.json');
  const common = {
    schema, packetSha256: packet, profile: 'publish', ...body.identity,
    runs: policy.runs, issues: [], coverage: body.coverage, missing: [omitted],
    exit: 3, message: 'Required behavior is missing.', cleared: false, verdict: 'UNVERIFIED',
  };
  assert.deepEqual(body.identity, { ...json('evidence/send/' + id.split('-')[0] + '.packet.json').identity,
    suiteSha256 });
  const sender = json('evidence/send/' + id + '.json');
  const review = json('evidence/review/' + id + '.json');
  assert.deepEqual(sender, { ...common, stage: 'handoff' });
  assert.deepEqual(review, { ...common, stage: 'review' });
  scenarios[id] = scenario(id, suite, sender, review, json('evidence/review/' + id + '.action.json'));
  console.log(id, review.verdict, 'missing', omitted);
}

const changed = 'evidence/control/changed.packet.json';
const altered = json('evidence/send/maple.packet.json');
altered.cases[0].outcome = 'CHANGED';
assert.deepEqual(json(changed), altered);
assert.throws(() => independentlyReview({
  packet: local(changed), suite: local('suites/strip-comments.json'), candidateSha: data.maple.candidate,
  suiteSha: data.maple.suite, packetSha: sha(changed),
}), /Case 1 differs/);
const control = controls.changedPacketNewPin;
assert.equal(control.message, 'Fresh evidence differs from the pinned packet.');
const changedAction = json('evidence/control/changed.action.json');
checkAction(changedAction, control);
scenarios.changedPacketNewPin = {
  ...scenarios.maple, packet: sha(changed), review: control.verdict, cleared: false,
  action: changedAction.outputs.verdict, independent: 'ERROR', rows: [],
};

const encode = value => JSON.stringify(value).replaceAll('<', '\\u003c');
const page = read('index.template.html').toString().replace('__DATA__', () => encode(web))
  .replace('__POLICY__', () => encode(policy)).replace('__SCENARIOS__', () => encode(scenarios));
if (process.argv[2] === '--render') writeFileSync(local('index.html'), page);
assert.ok(read('index.html').equals(Buffer.from(page)), 'Saved page differs from the verified evidence and template');
console.log('Verified seven saved scenarios. No target packages executed.');
