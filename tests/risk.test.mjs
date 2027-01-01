import assert from 'node:assert/strict';
import test from 'node:test';
import { riskSummary } from '../src/risk.mjs';

const pass = { status: 'PASS', returns: 'sync', value: 3 };
const load = { status: 'FAIL', code: 'LOAD_ERROR' };
const root = { mode: 'import', source: 'manifest:root' };
const learned = { mode: 'import', source: 'observed:explore:edge', args: [1], returns: 'sync', equals: 3 };
const row = (outcome, check = learned, observations = [pass, pass]) => ({ outcome, check, observations });
const sample = (cases, extra) => ({
  runs: 2, cases, missing: [], coverage: { calls: 1, expected: 1 }, verdict: 'HANDOFF', ...extra,
});
const diagnose = cases => riskSummary(sample(cases, { verdict: 'UNVERIFIED' }), 'UNVERIFIED', 'review');
const empty = { wrong: 0, load: 0, changed: 0, conflicts: 0, unstable: 0, incomplete: 0, missing: 0 };

test('handoff, publish and smoke are distinct, and inputs stay unchanged', () => {
  const publish = sample([row('PASS')]);
  const before = structuredClone(publish);
  assert.deepEqual(riskSummary(publish, 'HANDOFF', 'handoff'), { level: 'READY', counts: empty });
  assert.equal(riskSummary(publish, 'PASSED', 'review').level, 'CLEAR');
  assert.deepEqual(publish, before);
  const smoke = sample([row('PASS', learned, [pass])], { runs: 1, coverage: { calls: 1, expected: 0 } });
  assert.equal(riskSummary(smoke, 'SMOKE_PASSED', 'review').level, 'SMOKE');
  assert.equal(riskSummary(smoke, 'PASSED', 'review').level, 'HOLD');
  assert.equal(riskSummary(smoke, 'HANDOFF', 'handoff').level, 'READY');
});

test('hard failures dominate mixed results with disjoint case counts', () => {
  const cases = ['WRONG_RESULT', 'WRONG_RETURN_KIND', 'OBSERVED_CHANGE', 'BASELINE_CONFLICT',
    'UNSTABLE', 'INCOMPLETE'].map(outcome => row(outcome));
  cases.push(row('INCOMPLETE', root, [load, load]));
  const data = sample(cases, { missing: ['a', 'b'], verdict: 'FAILED' });
  assert.deepEqual(riskSummary(data, 'FAILED', 'review'), {
    level: 'BLOCK', counts: { wrong: 2, load: 1, changed: 1, conflicts: 1, unstable: 1, incomplete: 1, missing: 2 },
  });
});

test('only repeated root errors with prior same-mode observations block', () => {
  const failure = row('INCOMPLETE', root, [load, load]);
  const prior = row('INCOMPLETE', learned, [load, load]);
  assert.deepEqual(diagnose([failure, prior]), { level: 'BLOCK', counts: { ...empty, load: 1, incomplete: 1 } });
  for (const cases of [[failure], [failure, row('INCOMPLETE', { ...learned, mode: 'require' })],
    [prior], [prior, row('INCOMPLETE', root, [load])], [prior, row('INCOMPLETE', root, [load, pass])],
    [prior, row('INCOMPLETE', { ...root, export: 'bad' }, [load, load])]]) {
    assert.equal(diagnose(cases).level, 'HOLD');
  }
});

test('observed changes allow incomplete peers but conflicts and instability hold', () => {
  const change = row('OBSERVED_CHANGE');
  assert.equal(diagnose([change]).level, 'CHANGE');
  assert.equal(diagnose([change, row('INCOMPLETE')]).level, 'CHANGE');
  for (const outcome of ['BASELINE_CONFLICT', 'UNSTABLE', 'UNKNOWN'])
    assert.equal(diagnose([change, row(outcome)]).level, 'HOLD');
});

test('incomplete evidence, unknown status and stage mismatch never clear', () => {
  const good = sample([row('PASS')]);
  for (const data of [null, {}, sample([]), sample([row('UNKNOWN')]), sample([row('INCOMPLETE')]),
    sample([row('PASS', learned, [pass])]), sample([row('PASS', learned, [pass, { status: '?' }])]),
    { ...good, missing: ['entry'] }, { ...good, verdict: 'UNVERIFIED' }, { ...good, coverage: { calls: 1, expected: 0 } }])
    assert.equal(riskSummary(data, 'PASSED', 'review').level, 'HOLD');
  for (const [verdict, stage] of [['PASSED', 'handoff'], ['HANDOFF', 'review'], ['UNKNOWN', 'review'], ['PASSED', '?']])
    assert.equal(riskSummary(good, verdict, stage).level, 'HOLD');
});
