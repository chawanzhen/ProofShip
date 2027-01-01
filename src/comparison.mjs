import { isDeepStrictEqual as equal } from 'node:util';
import { inspect } from './inspect.mjs';
import { hashFile } from './witness.mjs';
import { readChecks, unsupportedReason, validateChecks, withConsumer } from './runtime.mjs';
import { runObservations } from './probe.mjs';
import { autoGaps, evidenceGaps } from './requirements.mjs';
import { fingerprint } from './learn.mjs';

export const diffSchema = 'proofship.diff.v1';
export const baselineSchema = 'proofship.baseline.v1';
const infrastructure = new Set(['TIMEOUT', 'EARLY_EXIT', 'PROBE_ERROR', 'UNSUPPORTED_RESULT']);

function classify(check, before, after, learned) {
  if (infrastructure.has(before.code) || infrastructure.has(after.code)) return 'UNVERIFIED';
  if (after.status !== 'PASS') return before.status === 'PASS' ? 'REGRESSION' : 'UNVERIFIED';
  if (learned && check.source.startsWith('observed:') &&
      (check.returns !== after.returns || !equal(check.equals, after.value))) return 'CHANGED';
  if (before.status === 'PASS' && (before.returns !== after.returns ||
      before.inverseReturns !== after.inverseReturns)) return 'REGRESSION';
  if (check.returns && after.returns !== check.returns) return 'VIOLATION';
  if (Object.hasOwn(check, 'equals')) {
    if (!equal(after.value, check.equals)) return 'VIOLATION';
    if (before.status !== 'PASS' || !equal(before.value, check.equals)) return 'FIXED';
  }
  return before.status === 'PASS' && equal(before.value, after.value) ? 'UNCHANGED' : 'CHANGED';
}

function decide(counts) {
  if (counts.VIOLATION || counts.REGRESSION) return 'FAILED';
  if (counts.BASELINE_CONFLICT) return 'UNVERIFIED';
  if (counts.CHANGED || counts.FIXED) return 'REVIEW';
  if (counts.UNVERIFIED) return 'UNVERIFIED';
  return 'UNCHANGED';
}

function assessBaseline(checks, first, second, learned) {
  const coverage = { calls: 0, expected: 0, exports: 0, loads: 0 };
  const issues = [];
  for (const [i, check] of checks.entries()) {
    if (check.args) coverage.calls++;
    else if (check.export !== undefined || check.callable) coverage.exports++;
    else coverage.loads++;
    if (Object.hasOwn(check, 'equals')) coverage.expected++;
    const a = first[i], b = second[i];
    if (!equal(a, b)) issues.push({ index: i + 1, reason: 'UNSTABLE' });
    else if (a.status !== 'PASS') issues.push({ index: i + 1, reason: 'INCOMPLETE', code: a.code });
    else if (['VIOLATION', 'CHANGED'].includes(classify(check, a, b, learned))) issues.push({ index: i + 1, reason: 'CONFLICT' });
  }
  const status = ['UNSTABLE', 'CONFLICT', 'INCOMPLETE'].find(reason => issues.some(item => item.reason === reason))
    ?? (coverage.calls ? 'READY' : coverage.exports ? 'EXPORT_ONLY' : 'LOAD_ONLY');
  return { status, runs: 2, coverage, issues };
}

export async function readSuite(suite) {
  const { contract, hash } = await readChecks(suite);
  const v4 = contract?.schema === 'proofship.suite.v4';
  const v3 = v4 || contract?.schema === 'proofship.suite.v3';
  const learned = v3 || contract?.schema === 'proofship.suite.v2';
  const keys = ['schema', 'package', 'baselineSha256', 'checks'];
  if (v3) keys.push('entries', 'conflicts');
  if (learned) keys.push('required');
  if ((!learned && contract?.schema !== 'proofship.suite.v1') ||
      Object.keys(contract).some(k => !keys.includes(k)))
    throw Error('Invalid ProofShip comparison suite.');
  if (learned && (!Array.isArray(contract.required) || contract.required.length > (v4 ? 320 : 80) ||
      !contract.required.every((id, i, all) => typeof id === 'string' && /^[a-f0-9]{64}$/.test(id)
        && (!i || id > all[i - 1])))) throw Error('Invalid automatic requirements.');
  if (v3 && (!Array.isArray(contract.entries) || contract.entries.length > 162 ||
      !contract.entries.every((id, i, a) => typeof id === 'string' && /^(?:require|import):[\s\S]+$/.test(id)
        && (!i || id > a[i-1])) || !Array.isArray(contract.conflicts) ||
      !contract.conflicts.every((id, i, a) => contract.required.includes(id) && (!i || id > a[i-1]))))
    throw Error('Invalid baseline evidence.');
  validateChecks(contract.checks, true, v4);
  return { contract, hash };
}

export async function compare({ baseline, archive, suite, baselineSha256, expected, required, baselineOnly = false }) {
  for (const file of [baseline, archive])
    if (!file || /[\r\n]/.test(file) || !/\.(tgz|tar\.gz)$/i.test(file)) throw Error('Expected two npm tarballs.');
  if (!suite || ![baselineSha256, expected].every(s => typeof s === 'string' && /^[0-9a-f]{64}$/.test(s)))
    throw Error('Supply a reviewed suite and both approved SHA-256 digests.');

  const { contract, hash } = await readSuite(suite);
  const inspected = await inspect(baseline, { collect: true, nodeIndex: true });
  const { npm: old, ...prior } = inspected;
  const { npm: current, ...next } = baselineOnly ? inspected
    : await inspect(archive, { collect: true, nodeIndex: true, required });
  const report = {
    schema: baselineOnly ? baselineSchema : diffSchema, node: process.version, suiteSha256: hash,
    baseline: prior, ...(!baselineOnly && { candidate: next }), counts: {}, cases: [],
  };
  function stop(verdict, message) {
    return { ...report, verdict, message };
  }
  if (prior.sha256 !== baselineSha256 || next.sha256 !== expected || contract.baselineSha256 !== baselineSha256)
    return stop('MISMATCH', 'The two pins must match the archives and the suite must belong to the baseline.');
  if (prior.package.name !== next.package.name || prior.package.name !== contract.package)
    throw Error('Both packages and the suite must name the same package.');
  const missing = autoGaps(contract.checks, contract.required, contract.schema);
  if (missing.length) return { ...stop('UNVERIFIED', 'Required behavior is missing.'), missing };
  for (const [label, result, npm] of [['baseline', prior, old], ['candidate', next, current]]) {
    if (result.verdict !== 'PRESENT') return stop(result.verdict, 'Static check blocked ' + label + '.');
    const message = unsupportedReason(npm);
    if (message) return stop('UNVERIFIED', message);
  }
  const run = (root, name) => runObservations(root, name, contract.checks);
  const left = await withConsumer(old, run);
  const repeat = await withConsumer(old, run);
  report.baselineCheck = assessBaseline(contract.checks, left, repeat, contract.required);
  const right = baselineOnly ? repeat : await withConsumer(current, run);
  if (await hashFile(baseline) !== baselineSha256 || await hashFile(archive) !== expected || await hashFile(suite) !== hash)
    return stop('MISMATCH', 'An input changed while comparing.');
  for (const [i, check] of contract.checks.entries()) {
    const before = left[i], after = right[i];
    const unstable = !equal(before, repeat[i]);
    let outcome = unstable ? 'UNVERIFIED' : classify(check, before, after, contract.required);
    if (outcome === 'VIOLATION' && contract.conflicts?.includes(fingerprint(check, contract.schema)))
      outcome = 'BASELINE_CONFLICT';
    report.counts[outcome] = (report.counts[outcome] ?? 0) + 1;
    report.cases.push({ check, before, ...(unstable && { repeat: repeat[i] }), after, outcome });
  }
  const verdict = decide(report.counts);
  if (verdict === 'UNCHANGED' && contract.required) {
    const gaps = evidenceGaps(contract.checks, contract.entries ?? [], contract.schema);
    if (gaps.length) return { ...stop('UNVERIFIED', 'Insufficient independent examples.'), missing: gaps.sort() };
  }
  if (verdict === 'UNCHANGED' && report.baselineCheck.status !== 'READY')
    return stop('UNVERIFIED', 'Loads and export checks do not exercise behavior. Add at least one call with args.');
  return { ...report, verdict: baselineOnly && verdict === 'UNCHANGED' ? 'READY' : verdict };
}
