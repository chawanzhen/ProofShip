import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const [input, output, consent] = process.argv.slice(2);
if (!input || !output || consent !== '--run-reviewed' || process.argv.length !== 5)
  throw Error('Use cycle.mjs <archiveDirectory> <newOutputDirectory> --run-reviewed with trusted archives.');
const cli = fileURLToPath(new URL('../../dist/proofship.cjs', import.meta.url));
const pins = JSON.parse(readFileSync(new URL('cases.json', import.meta.url)));
const digest = file => createHash('sha256').update(readFileSync(file)).digest('hex');
const cliSha256 = digest(cli);
const save = (file, data) => writeFileSync(file, JSON.stringify(data, null, 2) + '\n', { flag: 'wx' });

// Verify every archive before running even the first package. The contract is only a pair label.
const pairs = new Map();
for (const { url, sha256, contract, verdict } of pins) {
  const file = resolve(input, basename(url));
  assert.equal(digest(file), sha256, 'Unexpected digest for ' + file);
  if (!pairs.has(contract)) pairs.set(contract, {});
  const pair = pairs.get(contract);
  assert.ok(['PASSED', 'FAILED'].includes(verdict) && !pair[verdict]);
  pair[verdict] = { file, sha256 };
}
assert.equal(pairs.size, 4);
assert.equal(pins.length, 8);

function evidence({ outcome, before, after }) {
  if (before.status !== 'PASS' || !['CHANGED', 'VIOLATION', 'REGRESSION'].includes(outcome)) return false;
  if (after.status === 'PASS') return !isDeepStrictEqual(before, after);
  return outcome === 'REGRESSION' && after.status === 'FAIL' &&
    ['LOAD_ERROR', 'CALL_ERROR', 'MISSING_EXPORT', 'NOT_CALLABLE', 'WRONG_RESULT_SHAPE'].includes(after.code);
}

mkdirSync(output);
const summary = [];
for (const [contract, { PASSED: fixed, FAILED: broken }] of pairs) {
  const dir = resolve(output, basename(contract, '.json'));
  mkdirSync(dir);
  const suite = join(dir, 'suite.json');
  function run(step, args, exit, schema) {
    const child = spawnSync(process.execPath, [cli, ...args], {
      encoding: 'utf8', windowsHide: true, timeout: 90000, maxBuffer: 12 * 1024 ** 2,
    });
    assert.ifError(child.error);
    const report = JSON.parse(child.stdout);
    const file = join(dir, step + '.json');
    save(file, { ...report, exit: child.status });
    assert.equal(child.status, exit, file);
    assert.equal(report.schema, schema, file);
    return report;
  }

  const generated = run('generate', ['generate', fixed.file, '--out', suite], 0, 'proofship.suite.v1');
  assert.equal(generated.baselineSha256, fixed.sha256);
  assert.deepEqual(JSON.parse(readFileSync(suite)), generated);
  const suiteSha256 = digest(suite);
  // The SIP fixture tests native ESM resolution without starting a SIP session.
  const structural = contract === 'sip.json';
  assert.equal(generated.checks.some(c => c.args), !structural);
  if (structural) assert.ok(generated.checks.some(c => c.export === 'Web'));
  const status = structural ? 'EXPORT_ONLY' : 'READY';
  const controlExit = structural ? 3 : 0;
  const baseline = run('baseline', ['baseline', fixed.file, '--suite', suite, '--sha256', fixed.sha256],
    controlExit, 'proofship.baseline.v1');
  assert.equal(baseline.verdict, structural ? 'UNVERIFIED' : 'READY');
  assert.equal(baseline.baselineCheck.status, status);
  assert.equal(baseline.baseline.sha256, fixed.sha256);
  assert.equal(baseline.suiteSha256, suiteSha256);
  assert.equal(digest(suite), suiteSha256);

  const row = { contract, fixed: basename(fixed.file), broken: basename(broken.file),
    suiteSha256, checks: generated.checks.length, baseline: baseline.verdict, status };
  for (const [step, candidate] of [['control', fixed], ['regression', broken], ['restored', fixed]]) {
    const blocked = step === 'regression';
    const result = run(step, ['diff', fixed.file, candidate.file, '--suite', suite,
      '--baseline-sha256', fixed.sha256, '--sha256', candidate.sha256], blocked ? 1 : controlExit, 'proofship.diff.v1');
    assert.equal(result.baseline.sha256, fixed.sha256);
    assert.equal(result.candidate.sha256, candidate.sha256);
    assert.equal(result.suiteSha256, suiteSha256);
    assert.equal(digest(suite), suiteSha256);
    assert.equal(result.baselineCheck.status, status);
    assert.deepEqual(result.cases.map(c => c.check), generated.checks);
    if (blocked) {
      if (structural) assert.ok(result.cases.some(c => c.after.code === 'LOAD_ERROR' && c.outcome === 'REGRESSION'));
      assert.ok(['REVIEW', 'FAILED'].includes(result.verdict));
      row.evidence = result.cases.filter(evidence).length;
      assert.ok(row.evidence > 0, 'No observed regression for ' + contract);
    } else {
      assert.equal(result.verdict, structural ? 'UNVERIFIED' : 'UNCHANGED');
      assert.equal(result.counts.UNCHANGED, row.checks);
      assert.ok(result.cases.every(c =>
        c.outcome === 'UNCHANGED' && c.before.status === 'PASS' && isDeepStrictEqual(c.before, c.after)));
    }
    row[step] = result.verdict;
  }
  summary.push(row);
  console.log(JSON.stringify(row));
}
assert.equal(digest(cli), cliSha256);
save(join(output, 'provenance.json'), { node: process.version, platform: process.platform, cliSha256 });
save(join(output, 'summary.json'), summary);
