// Offline consistency only. This command never opens the candidate or executes its code.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual as same } from 'node:util';
import { openKnowledgeImageV5, verifyKnoloReceiptBundleV1 } from '@knolo/core';

const PIN = {
  sha256: '3dd216c939132bdeee4878874ab6a6e2c0bd3d44e0a2c6d2b8117658d41a18fc',
  stateRoot: 'sha256-94fc008e399ce325ce68777acb99442da15b675002ca22560ce04c0a75759c01',
};
const defaultProof = fileURLToPath(new URL('runtime-proof/', import.meta.url));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const digest = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const text = value => typeof value === 'string' && value.trim().length > 0;
const utf8 = bytes => new TextDecoder('utf-8', { fatal: true }).decode(bytes);
const only = (obj, keys) => obj && typeof obj === 'object' && !Array.isArray(obj)
  && Object.keys(obj).every(key => keys.includes(key));
const kind = value => value === 'promise' || value === 'sync';

function approvedFile(file, expected, type) {
  const limit = type === 'suite' ? 65536 : 4 * 1024 * 1024;
  const stat = lstatSync(file);
  assert(stat.isFile() && stat.size <= limit, 'Expected a bounded regular file.');
  const bytes = readFileSync(file);
  assert(bytes.length <= limit && sha(bytes) === expected, 'File differs from its approved SHA-256.');
  return JSON.parse(utf8(bytes), (_, value) => {
    if (typeof value === 'number') {
      assert(Number.isFinite(value) && !Object.is(value, -0), 'Invalid JSON number.');
      if (type === 'suite' && Number.isInteger(value)) assert(Number.isSafeInteger(value), 'Unsafe suite integer.');
    }
    return value;
  });
}

function publishPolicy(dir) {
  const image = readFileSync(join(dir, 'rules.v5'));
  assert(sha(image) === PIN.sha256 && same(JSON.parse(utf8(readFileSync(join(dir, 'pin.json')))), PIN),
    'Unexpected policy image or pin.');
  const bundle = JSON.parse(utf8(readFileSync(join(dir, 'publish.json'))));
  const report = verifyKnoloReceiptBundleV1(bundle, image);
  assert(report.ok && report.integrity === 'record-and-replay' && report.redactedCaller
    && report.decision === 'allow' && report.principal === 'box:reader'
    && report.byteSha256 === PIN.sha256 && report.stateRoot === PIN.stateRoot, 'Policy replay failed.');

  const { query, match, hitCount, imageId, queryResult, returned } = bundle.receipt;
  assert(query === 'publish candidate' && match === 'all' && imageId === 'skills'
    && hitCount === 1 && queryResult.hits.length === 1 && same(queryResult.plan, {
      version: 1, source: 'knowledge-image-v5', kind: 'chunk', filters: [], search: null, limit: 8,
      textQuery: { mode: 'all', rank: 'relevance', terms: [
        { text: 'publish', phrase: false }, { text: 'candidate', phrase: false },
      ] },
    }), 'Expected the publish query and a single result.');
  const { objectId } = queryResult.hits[0];
  const chunk = openKnowledgeImageV5(image).getObject(objectId);
  assert(chunk?.kind === 'chunk' && chunk.meta.path === 'runtime-rules/publish/SKILL.md'
    && same(returned, [{ objectId, start: 0, end: chunk.bytes.length }]), 'Incomplete publish policy.');
  const block = utf8(chunk.bytes).trimEnd().split('```');
  assert(block.length === 3 && block[1].startsWith('json\n') && !block[2], 'Expected a single JSON rule.');
  const { schema, ...rule } = JSON.parse(block[1].slice(5));
  const { ruleText, required } = rule;
  assert(schema === 'proofship-runtime-policy-v2' && text(ruleText) && Array.isArray(required)
    && same(rule, { profile: 'publish', runs: 2, minCalls: 1, minExpected: 1, perEntry: true, required, ruleText }),
    'Unsupported publish policy.');
  for (const item of required) {
    assert(only(item, ['id', 'package', 'check']) && text(item.id) && text(item.package)
      && item.check?.args && Object.hasOwn(item.check, 'equals') && !Object.hasOwn(item.check, 'source'),
      'Invalid required behavior.');
    validateCheck({ ...item.check, source: item.id });
  }
  return { ...PIN, query, objectId, receiptId: report.receiptId, ...rule };
}

function validateCheck(check) {
  assert(only(check, ['mode', 'export', 'source', 'args', 'aliases', 'equals', 'callable', 'returns',
    'receiver', 'project', 'setup', 'inverse']), 'Unexpected suite check.');
  const { mode, export: key, args, source, receiver, returns, project, setup, inverse } = check;
  assert(text(source) && ['require', 'import'].includes(mode) && (key === undefined || text(key)),
    'Invalid check source, mode or export.');
  if (args === undefined) {
    assert(only(check, ['mode', 'export', 'source', 'callable'])
      && (check.callable === undefined || (check.callable === true && (mode === 'require' || key))),
      'Invalid load or export check.');
    return;
  }
  assert(Array.isArray(args) && (mode === 'require' || key) && check.callable === undefined
    && (receiver === undefined || (key && ['default', 'module'].includes(receiver)))
    && (returns === undefined || kind(returns)), 'Invalid call check.');
  const { aliases } = check;
  if (aliases !== undefined) {
    assert(Array.isArray(aliases) && aliases.length, 'Expected argument aliases.');
    const assigned = new Set();
    for (const [i, pair] of aliases.entries()) {
      assert(Array.isArray(pair) && pair.length === 2 && pair.every(Number.isInteger), 'Invalid alias pair.');
      const [to, from] = pair;
      assert(0 <= from && from < to && to < args.length && (!i || to > aliases[i - 1][0])
        && !assigned.has(from) && args[from] !== null && typeof args[from] === 'object'
        && same(args[from], args[to]), 'Invalid shared argument.');
      assigned.add(to);
    }
  }
  if (inverse !== undefined) assert(text(inverse) && args.length === 1 && typeof args[0] === 'string'
    && args[0] === check.equals && project === undefined && setup === undefined, 'Invalid inverse.');
  if (project !== undefined) assert(['version', 'isoDate'].includes(project)
    && (!Object.hasOwn(check, 'equals') || typeof check.equals === 'string'), 'Invalid projection.');
  if (setup !== undefined) assert(only(setup, ['from', 'export', 'property'])
    && mode === 'import' && (receiver === 'default' || (!receiver && key === 'default'))
    && setup.export === 'default' && text(setup.from) && setup.from.startsWith('./')
    && setup.from.slice(2).split('/').every(s => /^[a-zA-Z0-9_-][a-zA-Z0-9_.-]*$/.test(s))
    && text(setup.property) && /^[$a-zA-Z_][$\w]*$/.test(setup.property)
    && !['__proto__', 'prototype', 'constructor'].includes(setup.property), 'Invalid setup.');
}

function outcome(check, observations) {
  for (const obs of observations) {
    if (obs?.status === 'FAIL') {
      assert(only(obs, ['status', 'code', 'message', 'returns', 'inverseReturns']) && text(obs.code)
        && (obs.message === undefined || text(obs.message)) && (obs.returns === undefined || kind(obs.returns))
        && (obs.inverseReturns === undefined || kind(obs.inverseReturns)), 'Invalid failure observation.');
    } else if (check.args) {
      assert(obs?.status === 'PASS' && only(obs, ['status', 'returns', 'inverseReturns', 'value'])
        && Object.hasOwn(obs, 'value') && kind(obs.returns)
        && (check.inverse ? kind(obs.inverseReturns) : obs.inverseReturns === undefined)
        && Buffer.byteLength(JSON.stringify(obs.value)) <= 8192, 'Invalid call observation.');
    } else assert(same(obs, { status: 'PASS' }), 'Invalid load observation.');
  }
  const [first, second] = observations;
  if (!same(first, second)) return 'UNSTABLE';
  if (first?.status !== 'PASS') return 'INCOMPLETE';
  if (check.returns && check.returns !== first.returns) return 'WRONG_RETURN_KIND';
  if (Object.hasOwn(check, 'equals') && !same(check.equals, first.value)) return 'WRONG_RESULT';
  return 'PASS';
}

function canonical(value) {
  if (!value || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  return '{' + Object.keys(value).sort().map(key =>
    JSON.stringify(key) + ':' + canonical(value[key])).join(',') + '}';
}

function fingerprint({ source, ...body }, schema) {
  if (schema === 'proofship.suite.v4') return sha(canonical({ ...body, source }));
  return sha((source.startsWith('observed:') ? 'observed:' : '') + canonical(body));
}

// Recompute the narrow one-example exception without importing the live policy.
function supportedExample(example, rows) {
  const plain = r => !r.inverse && !r.project && !r.setup && !r.receiver && !r.aliases && r.args?.length === 1;
  if (!plain(example) || !/^README:L\d+$/.test(example.source)) return false;
  const input = typeof example.args[0], output = typeof example.equals;
  if (!['string', 'number'].includes(input) || !['string', 'number', 'boolean'].includes(output)) return false;
  const values = new Set(), answers = new Set();
  for (const c of rows) {
    if (!plain(c) || c.source !== 'observed:explore:feedback' || c.mode !== example.mode ||
        c.export !== example.export || !c.returns || (example.returns && example.returns !== c.returns) ||
        typeof c.args[0] !== input || c.args[0] === example.args[0] || typeof c.equals !== output) continue;
    values.add(c.args[0]);
    answers.add(c.equals);
  }
  return values.size >= 12 && answers.size >= 2;
}

function decide({ checks, package: name, required, entries, conflicts, schema }, rows, policy) {
  const outcomes = checks.map((check, index) => {
    validateCheck(check);
    const row = rows[index];
    let result = outcome(check, row.observations);
    if (required && check.source.startsWith('observed:') && result.startsWith('WRONG_'))
      result = 'OBSERVED_CHANGE';
    if (conflicts?.includes(fingerprint(check, schema)) && result.startsWith('WRONG_'))
      result = 'BASELINE_CONFLICT';
    assert(same(row, { check, observations: row.observations, outcome: result }),
      'Case ' + (index + 1) + ' differs from the suite or its observed outcome.');
    return result;
  });
  const calls = checks.filter((check, i) => check.args && outcomes[i] === 'PASS');
  const exact = calls.filter(check => Object.hasOwn(check, 'equals'));
  const coverage = { calls: calls.length, expected: exact.length };
  if (outcomes.some(o => o === 'WRONG_RETURN_KIND' || o === 'WRONG_RESULT'))
    return { coverage, verdict: 'FAILED', missing: [], message: 'A stable result differs from the approved suite.' };
  if (outcomes.includes('BASELINE_CONFLICT'))
    return { coverage, verdict: 'UNVERIFIED', missing: [], message: 'The baseline already conflicts with this expectation.' };
  if (outcomes.some(o => o !== 'PASS'))
    return { coverage, verdict: 'UNVERIFIED', missing: [], message: 'Incomplete or unstable observations.' };

  const gaps = new Set();
  if (required) {
    const adaptive = schema === 'proofship.suite.v4';
    if (adaptive && entries.length > 80) gaps.add('partial:surface');
    const seen = new Set(exact.map(c => fingerprint(c, schema)));
    if (adaptive) for (const id of seen) if (!required.includes(id)) gaps.add('unsealed:' + id);
    for (const id of required) if (!seen.has(id)) gaps.add('auto:' + id);
    const groups = new Map((entries ?? []).map(key => [key, []]));
    for (const c of checks) {
      if (!c.callable && !c.args) continue;
      const key = c.export?.replaceAll('%', '%25').replaceAll('<', '%3C') ?? '<module>';
      const id = c.mode + ':' + key;
      if (!groups.has(id)) groups.set(id, []);
      if (!c.inverse && exact.includes(c) && !c.source.startsWith('observed:')) groups.get(id).push(c);
    }
    for (const [id, group] of groups) {
      if (group.length === 0) gaps.add('independent:' + id);
      else if (adaptive && group.every(c => ['usage:runner:', 'oracle:math:', 'oracle:text:'].some(s => c.source.startsWith(s))))
        gaps.add('corroboration:' + id);
      else if (group.some(c => c.args.length) && group.every(c => same(c.args, group[0].args)) &&
          !(adaptive && group.some(c => supportedExample(c, exact))))
        gaps.add('diversity:' + id);
    }
  }
  for (const check of calls) {
    if (exact.some(other => other.mode === check.mode && other.export === check.export)) continue;
    const key = check.export === undefined ? '<module>' : check.export.replaceAll('%', '%25').replaceAll('<', '%3C');
    gaps.add('entry:' + check.mode + ':' + key);
  }
  for (const requirement of policy.required) {
    if (requirement.package === name && !exact.some(({ source, ...check }) => same(check, requirement.check)))
      gaps.add(requirement.id);
  }
  const missing = [...gaps].sort();
  if (missing.length) return { coverage, verdict: 'UNVERIFIED', missing, message: 'Required behavior is missing.' };
  if (calls.length < policy.minCalls || exact.length < policy.minExpected)
    return { coverage, verdict: 'UNVERIFIED', missing, message: 'Insufficient calls or expected values for this policy.' };
  return { coverage, verdict: 'PASSED', missing };
}

export function independentlyReview({ packet, suite, candidateSha, suiteSha, packetSha, proofDir = defaultProof }) {
  assert([candidateSha, suiteSha, packetSha].every(digest), 'Supply three approved SHA-256 digests.');
  const contract = approvedFile(suite, suiteSha, 'suite');
  const body = approvedFile(packet, packetSha, 'packet');
  const { checks, baselineSha256 } = contract;
  const v4 = contract.schema === 'proofship.suite.v4';
  const v3 = v4 || contract.schema === 'proofship.suite.v3';
  const learned = v3 || contract.schema === 'proofship.suite.v2';
  const keys = ['schema', 'package', 'checks', 'baselineSha256'];
  if (learned) {
    keys.push('required');
    assert(Array.isArray(contract.required) && contract.required.length <= (v4 ? 320 : 80)
      && contract.required.every((v, i, a) => digest(v) && (i === 0 || a[i-1] < v)), 'Invalid required behavior list.');
  }
  if (v3) {
    keys.push('entries', 'conflicts');
    assert(Array.isArray(contract.entries) && contract.entries.length <= 162 &&
      contract.entries.every((id, i, a) => text(id) && /^(?:require|import):[\s\S]+$/.test(id) && (!i || a[i-1] < id))
      && Array.isArray(contract.conflicts) && contract.conflicts.every((id, i, a) =>
        contract.required.includes(id) && (!i || a[i-1] < id)), 'Invalid baseline evidence.');
  }
  assert(only(contract, keys) && (learned || contract.schema === 'proofship.suite.v1')
    && digest(baselineSha256) && text(contract.package) && Array.isArray(checks)
    && checks.length >= 1 && checks.length <= (v4 ? 320 : 80), 'Invalid suite.');

  const policy = publishPolicy(proofDir);
  const { identity, cases, runs } = body;
  const { node, platform, arch, package: pkg } = identity;
  assert([node, platform, arch, pkg.version].every(text) && same(pkg, { name: contract.package, version: pkg.version })
    && same(identity, { node, platform, arch, package: pkg, candidateSha256: candidateSha, suiteSha256: suiteSha,
      baselineSha256, policy }), 'Packet identity differs from approval.');
  assert((runs === policy.runs || runs === 0) && Array.isArray(cases) && cases.length === checks.length
    && cases.every(c => Array.isArray(c?.observations) && c.observations.length === runs),
    'Inconsistent observation count.');

  const result = decide(contract, cases, policy);
  if (runs === 0) {
    assert(text(body.message), 'Missing reason for a skipped run.');
    result.message = body.message;
  }
  const verdict = result.verdict === 'PASSED' ? 'HANDOFF' : result.verdict;
  assert(same(body, { schema: 'proofship.handoff.v1', identity, cases, runs, ...result, verdict }),
    'Packet summary disagrees with independent review.');
  return { ...result, cleared: false, executed: false, profile: policy.profile, runs, packetSha256: packetSha };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    const args = process.argv.slice(2);
    assert(args.length === 5 || args.length === 6,
      'Usage: node knolo/independent.mjs <packet> <suite> <candidateSha> <suiteSha> <packetSha> [proofDir]');
    const [packet, suite, candidateSha, suiteSha, packetSha, proofDir] = args;
    const result = independentlyReview({ packet, suite, candidateSha, suiteSha, packetSha, proofDir });
    console.log(JSON.stringify(result));
    process.exitCode = { PASSED: 0, FAILED: 1, UNVERIFIED: 3 }[result.verdict];
  } catch (error) {
    console.log(JSON.stringify({ verdict: 'ERROR', cleared: false, executed: false, message: error.message }));
    process.exitCode = 2;
  }
}
