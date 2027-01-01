import { createHash } from 'node:crypto';
import { lstat, readFile, writeFile } from 'node:fs/promises';
import { isDeepStrictEqual as equal } from 'node:util';
import { readSuite } from './comparison.mjs';
import { inspect } from './inspect.mjs';
import { runObservations } from './probe.mjs';
import { unsupportedReason, withConsumer } from './runtime.mjs';
import { hashFile } from './witness.mjs';
import { autoGaps, evidenceGaps, missingRequirements } from './requirements.mjs';
import { riskSummary } from './risk.mjs';
import { fingerprint } from './learn.mjs';

export const handoffSchema = 'proofship.handoff.v1';
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const isDigest = value => typeof value === 'string' && /^[0-9a-f]{64}$/.test(value);
const isPath = value => typeof value === 'string' && value.trim() && !/[\r\n\0]/.test(value);

function evaluate(check, observations) {
  const [first] = observations;
  if (observations.some(row => !equal(first, row))) return 'UNSTABLE';
  if (first.status !== 'PASS') return 'INCOMPLETE';
  if (check.returns && first.returns !== check.returns) return 'WRONG_RETURN_KIND';
  if (Object.hasOwn(check, 'equals') && !equal(first.value, check.equals)) return 'WRONG_RESULT';
  return 'PASS';
}

async function exercise(npm, { checks, required, entries, conflicts, schema }, policy, staticVerdict) {
  const reason = staticVerdict === 'PRESENT' ? unsupportedReason(npm) : 'Static inspection: ' + staticVerdict;
  const runs = [];
  if (!reason) {
    for (let i = 0; i < policy.runs; i++)
      runs.push(await withConsumer(npm, (root, name) => runObservations(root, name, checks)));
  }
  const coverage = { calls: 0, expected: 0 };
  const cases = checks.map((check, i) => {
    const observations = runs.map(rows => rows[i]);
    let outcome = reason ? 'INCOMPLETE' : evaluate(check, observations);
    if (required && check.source.startsWith('observed:') && outcome.startsWith('WRONG_'))
      outcome = 'OBSERVED_CHANGE';
    if (conflicts && outcome.startsWith('WRONG_') && conflicts.includes(fingerprint(check, schema)))
      outcome = 'BASELINE_CONFLICT';
    if (outcome === 'PASS' && check.args) {
      coverage.calls++;
      if (Object.hasOwn(check, 'equals')) coverage.expected++;
    }
    return { check, observations, outcome };
  });
  const evidence = { runs: runs.length, coverage, cases, missing: [] };
  if (cases.some(row => row.outcome === 'WRONG_RESULT' || row.outcome === 'WRONG_RETURN_KIND'))
    return { ...evidence, verdict: 'FAILED', message: 'A stable result differs from the approved suite.' };
  if (cases.some(row => row.outcome === 'BASELINE_CONFLICT'))
    return { ...evidence, verdict: 'UNVERIFIED', message: 'The baseline already conflicts with this expectation.' };
  if (cases.some(row => row.outcome !== 'PASS'))
    return { ...evidence, verdict: 'UNVERIFIED', message: reason || 'Incomplete or unstable observations.' };
  const missing = [...missingRequirements(npm.manifest.name, checks, policy), ...autoGaps(checks, required, schema)];
  if (required && policy.profile === 'publish') missing.push(...evidenceGaps(checks, entries ?? [], schema));
  missing.sort();
  if (missing.length)
    return { ...evidence, missing, verdict: 'UNVERIFIED', message: 'Required behavior is missing.' };
  if (coverage.calls < policy.minCalls || coverage.expected < policy.minExpected)
    return { ...evidence, verdict: 'UNVERIFIED', message: 'Insufficient calls or expected values for this policy.' };
  return { ...evidence, verdict: 'HANDOFF' };
}

export async function handoff({ archive, suite, expected, suiteSha256, profile, proof, out, packet, pin }) {
  const producing = out !== undefined;
  if (![archive, suite, proof].every(isPath) || !/\.(tgz|tar\.gz)$/i.test(archive) ||
      ![expected, suiteSha256].every(isDigest) || !['smoke', 'publish'].includes(profile))
    throw Error('Supply a trusted npm archive, suite, both approved digests, profile and proof directory.');
  if (producing ? !isPath(out) || packet !== undefined || pin !== undefined : !isPath(packet) || !isDigest(pin))
    throw Error('Choose an output file or a packet with its independently approved SHA-256.');

  const mismatch = message => ({ schema: handoffSchema, verdict: 'MISMATCH', message });
  const { contract, hash } = await readSuite(suite);
  if (hash !== suiteSha256 || !isDigest(contract.baselineSha256))
    return mismatch('Check the approved suite digest and its baseline identity.');
  const candidate = await inspect(archive, { collect: true, nodeIndex: true });
  if (candidate.sha256 !== expected || candidate.package.name !== contract.package)
    return mismatch('Candidate digest or package identity differs from approval.');

  const { loadRuntimePolicy } = await import('../knolo/runtime-policy.mjs');
  const policy = await loadRuntimePolicy(profile, proof);
  const identity = {
    node: process.version, platform: process.platform, arch: process.arch,
    package: candidate.package, candidateSha256: expected,
    suiteSha256, baselineSha256: contract.baselineSha256, policy,
  };
  if (!producing) {
    const info = await lstat(packet);
    if (!info.isFile() || info.size > 4 * 1024 * 1024) throw Error('Expected a regular packet up to 4 MiB.');
    const bytes = await readFile(packet);
    if (digest(bytes) !== pin) return mismatch('Packet does not match its approved digest.');
    const received = JSON.parse(bytes.toString('utf8'));
    if (received?.schema !== handoffSchema || !equal(received.identity, identity))
      return mismatch('Packet refers to different inputs, runtime or policy.');
  }

  const evidence = await exercise(candidate.npm, contract, policy, candidate.verdict);
  if (await hashFile(archive) !== expected || await hashFile(suite) !== suiteSha256)
    return mismatch('Candidate or suite changed during execution.');

  // Recreate all packet bytes locally, including the producer verdict.
  const body = { schema: handoffSchema, identity, ...evidence };
  const bytes = JSON.stringify(body) + '\n';
  const packetSha256 = digest(bytes);
  if (producing) {
    await writeFile(out, bytes, { flag: 'wx' });
    if (await hashFile(out) !== packetSha256) return mismatch('Written packet changed.');
  } else if (packetSha256 !== pin || await hashFile(packet) !== pin) {
    return mismatch('Fresh evidence differs from the pinned packet.');
  }
  const approved = profile === 'publish' ? 'PASSED' : 'SMOKE_PASSED';
  const verdict = !producing && evidence.verdict === 'HANDOFF' ? approved : evidence.verdict;
  const issues = evidence.cases.flatMap(({ outcome, check }, i) =>
    outcome === 'PASS' ? [] : [{ caseIndex: i + 1, source: check.source, outcome }]);
  return {
    schema: handoffSchema, verdict, packetSha256, profile, ...identity, runs: evidence.runs, issues,
    risk: riskSummary(evidence, verdict, producing ? 'handoff' : 'review'),
    stage: producing ? 'handoff' : 'review', cleared: verdict === 'PASSED',
    coverage: evidence.coverage, missing: evidence.missing, ...(evidence.message && { message: evidence.message }),
  };
}
