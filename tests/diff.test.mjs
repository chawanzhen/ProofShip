import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { createSync } from 'tar';
import { generate } from '../src/generate.mjs';

const cli = fileURLToPath(new URL('../dist/proofship.cjs', import.meta.url));
const runtimeTest = Number(process.versions.node.split('.')[0]) >= 24 ? test : test.skip;
const example = "```js\nconst { double } = require('paper-api');\ndouble(3); //=> 6\n```";
const call = { mode: 'require', export: 'double', args: [3], source: 'example' };

function archive(t, cjs, { esm = 'export function flag() { return true }', name = 'paper-api', version = '1.0.0' } = {}) {
  const cwd = mkdtempSync(join(tmpdir(), 'proofship-diff-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true, maxRetries: 3 }));
  const pkg = join(cwd, 'package');
  mkdirSync(pkg);
  const manifest = { name, version, types: './index.d.ts', exports: { import: './index.mjs', require: './index.cjs' } };
  writeFileSync(join(pkg, 'package.json'), JSON.stringify(manifest));
  writeFileSync(join(pkg, 'README.md'), example);
  writeFileSync(join(pkg, 'index.d.ts'), 'export declare function flag(): boolean;');
  writeFileSync(join(pkg, 'index.cjs'), cjs);
  writeFileSync(join(pkg, 'index.mjs'), esm);
  const file = join(cwd, 'package.tgz');
  createSync({ cwd, file, gzip: true }, ['package']);
  return { file, sha: createHash('sha256').update(readFileSync(file)).digest('hex') };
}

function run(code, ...args) {
  const { status, error, stderr, stdout } = spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' });
  assert.ifError(error);
  assert.equal(status, code, stderr || stdout);
  return JSON.parse(stdout);
}

function diff(verdict, old, next, suite, baselineHash = old.sha, hash = next.sha) {
  const args = ['diff', old.file, next.file, '--baseline-sha256', baselineHash, '--sha256', hash];
  if (suite) {
    const file = old.file + '.json';
    const contract = Array.isArray(suite)
      ? { schema: 'proofship.suite.v1', package: 'paper-api', baselineSha256: old.sha, checks: suite }
      : suite;
    writeFileSync(file, JSON.stringify(contract));
    args.push('--suite', file);
  }
  const code = { UNCHANGED: 0, REVIEW: 1, FAILED: 1, MISMATCH: 1, ERROR: 2, UNVERIFIED: 3 }[verdict];
  const report = run(code, ...args);
  assert.equal(report.schema, 'proofship.diff.v1');
  assert.equal(report.verdict, verdict);
  return report;
}

test('generate extracts README examples and declared names without executing either entry', t => {
  const marker = join(tmpdir(), 'proofship-marker-' + randomUUID());
  t.after(() => rmSync(marker, { force: true }));
  const write = `fs.writeFileSync(${JSON.stringify(marker)}, 'loaded')`;
  const old = archive(t, `const fs = require('node:fs'); ${write}`, { esm: `import fs from 'node:fs'; ${write}` });
  const suite = run(0, 'generate', old.file);
  assert.equal(existsSync(marker), false);
  assert.equal(suite.schema, 'proofship.suite.v1');
  assert.equal(suite.package, 'paper-api');
  assert.equal(suite.baselineSha256, old.sha);
  assert.ok(suite.checks.some(c => c.export === 'flag' && c.args === undefined));
  assert.deepEqual(suite.checks.find(c => c.source === 'README:L3'), { ...call, equals: 6, returns: 'sync', source: 'README:L3' });
});

runtimeTest('diff keeps both entry modes and reports a removed named export', t => {
  const old = archive(t, 'exports.double = x => x * 2');
  const suite = run(0, 'generate', old.file);
  const next = archive(t, 'exports.double = x => x + x', { version: '1.1.0' });
  const report = diff('UNCHANGED', old, next, suite);
  assert.equal(report.counts.UNCHANGED, suite.checks.length);
  assert.equal(report.cases.find(c => c.check.source === 'README:L3').after.value, 6);
  const missing = archive(t, 'exports.double = x => x * 2', { esm: 'export const other = true' });
  const failed = diff('FAILED', old, missing, suite);
  assert.equal(failed.cases.find(c => c.check.export === 'flag').after.code, 'MISSING_EXPORT');
});

runtimeTest('an observed change needs review unless it contradicts an expected result', t => {
  const old = archive(t, 'exports.double = x => x * 2');
  const next = archive(t, 'exports.double = x => x * 3');
  const [row] = diff('REVIEW', old, next, [call]).cases;
  assert.equal(row.outcome, 'CHANGED');
  assert.equal(row.before.value, 6);
  assert.equal(row.after.value, 9);
  diff('FAILED', old, next, [{ ...call, equals: 6 }]);
});

runtimeTest('round trips compare the decoded string with the original input', t => {
  const encode = 'exports.encode = x => "@" + x; ';
  const old = archive(t, encode + 'exports.decode = x => x.slice(1)');
  const next = archive(t, encode + 'exports.decode = x => x');
  const checks = [{ mode: 'require', export: 'encode', inverse: 'decode', args: ['雪'], equals: '雪', source: 'example' }];
  const [row] = diff('FAILED', old, next, checks).cases;
  assert.equal(row.before.value, '雪');
  assert.equal(row.after.value, '@雪');
});

runtimeTest('a new exception fails, while two exceptions or non-JSON results prove nothing', t => {
  const old = archive(t, 'exports.double = x => x * 2');
  const broken = archive(t, 'exports.double = () => { throw Error("oops") }');
  const lossy = archive(t, 'exports.double = () => ({ value: undefined })');
  assert.equal(diff('FAILED', old, broken, [call]).cases[0].after.code, 'CALL_ERROR');
  diff('UNVERIFIED', broken, broken, [call]);
  assert.equal(diff('UNVERIFIED', lossy, lossy, [call]).cases[0].before.code, 'UNSUPPORTED_RESULT');
});

test('both digests and the generated baseline pin must match', t => {
  const old = archive(t, 'exports.double = x => x * 2');
  const next = archive(t, 'exports.double = x => x * 3');
  diff('MISMATCH', old, next, [call], next.sha);
  diff('MISMATCH', old, next, [call], old.sha, old.sha);
  diff('MISMATCH', old, next, run(0, 'generate', next.file));
});

test('diff rejects absent or empty suites, invalid checks and unrelated package names', t => {
  const old = archive(t, 'exports.double = x => x * 2');
  const other = archive(t, 'exports.double = x => x * 2', { name: 'other-api' });
  diff('ERROR', old, old);
  diff('ERROR', old, old, []);
  diff('ERROR', old, old, [{ ...call, args: '3' }]);
  diff('ERROR', old, other, [call]);
});

test('typed and inferred calls are labelled, mutators stay load-only', () => {
  const files = new Map([
    ['index.d.ts', Buffer.from('export function format(n: number): string\nexport function setTheme(t: string): void')],
    ['README.md', Buffer.from("~~~js\nimport {format as fmt} from 'paper-api'\n~~~\n~~~js\nfmt(3) // '3'\nsetTheme('blue')\n~~~")],
  ]);
  const { checks } = generate({ manifest: { name: 'paper-api', type: 'module' }, files }, '0'.repeat(64));
  assert.ok(checks.some(c => c.export === 'format' && c.source === 'inferred:README:L5' && c.equals === '3'));
  assert.ok(checks.some(c => c.source.startsWith('boundary:') && c.args[0] === 0));
  assert.deepEqual(checks.filter(c => c.export === 'setTheme').map(c => c.args), [undefined]);
});

test('explicit expectations outrank identical inferred calls and keep the receiver in variants', () => {
  const files = new Map([['README.md', Buffer.from(
    "~~~js\nfoo.double(2) // 4\n~~~\n~~~js\nconst foo=require('foo')\nfoo.double(2) // 4\n~~~")]]);
  const { checks } = generate({ manifest: { name: 'foo' }, files }, '0'.repeat(64));
  assert.equal(checks.find(c => c.args?.[0] === 2).source, 'README:L6');
  assert.ok(checks.some(c => c.source.startsWith('boundary:') && c.receiver === 'module'));
});

test('usage without an answer never shadows a later literal expectation', () => {
  const files = new Map([['README.md', Buffer.from(
    "~~~js\nconst { sum } = require('math');\nsum(1, 2)\nsum(1, 2) // => 3\n~~~")]]);
  const { checks } = generate({ manifest: { name: 'math' }, files }, '0'.repeat(64));
  assert.deepEqual(checks.filter(c => c.export === 'sum' && c.args?.[0] === 1), [
    { mode: 'require', export: 'sum', args: [1, 2], equals: 3, returns: 'sync', source: 'README:L4' },
  ]);
});

test('a long list of usage-only calls does not crowd out a documented answer', () => {
  const usage = Array.from({ length: 32 }, (_, i) => 'api.f(' + i + ')');
  const files = new Map([['README.md', Buffer.from([
    '~~~js', "const api = require('math');", ...usage, 'api.f(100) // 200', '~~~',
  ].join('\n'))]]);
  const { checks } = generate({ manifest: { name: 'math' }, files }, '0'.repeat(64));
  assert.ok(checks.some(row => row.source === 'README:L35' && row.equals === 200));
});

test('repeated README calls retain the strict return kind and reject conflicting answers', () => {
  function parse(answer) {
    const files = new Map([['README.md', Buffer.from(
      "~~~js\nconst api = require('math');\nawait api.f(1) // 2\napi.f(1) // " + answer + "\n~~~")]]);
    return generate({ manifest: { name: 'math' }, files }, '0'.repeat(64)).checks;
  }
  const call = parse(2).find(row => row.args?.[0] === 1);
  assert.equal(call.returns, 'sync');
  assert.equal(call.source, 'README:L4');
  assert.throws(() => parse(3), /Conflicting.*L3.*L4/);
});

runtimeTest('generate writes a fresh runtime contract with only direct expectations', t => {
  const old = archive(t, 'exports.double = x => 2 * x');
  const file = old.file + '.json';
  const contract = run(0, 'generate', old.file, '--runtime-contract', '--out', file);
  assert.deepEqual(contract, { package: 'paper-api', checks: [{ mode: 'require', export: 'double', args: [3], returns: 'sync', equals: 6 }] });
  assert.equal(run(2, 'generate', old.file, '--out', file).verdict, 'ERROR');
  assert.deepEqual(JSON.parse(readFileSync(file)), contract);
  assert.equal(run(0, 'runtime', old.file, '--contract', file, '--sha256', old.sha).verdict, 'PASSED');
});

runtimeTest('the Action never falls back to presence when comparison inputs are partial', t => {
  const old = archive(t, 'exports.double = x => x * 2');
  const suite = old.file + '.json';
  run(0, 'generate', old.file, '--out', suite);
  const output = old.file + '.txt';
  const env = { ...process.env, GITHUB_ACTIONS: 'true', GITHUB_OUTPUT: output,
    INPUT_ARCHIVE: old.file, INPUT_BASELINE: old.file, INPUT_SUITE: suite,
    INPUT_EXPECTED_SHA256: old.sha };
  for (const [pin, status, verdict] of [[undefined, 2, 'ERROR'], ['0'.repeat(64), 1, 'MISMATCH'], [old.sha, 0, 'UNCHANGED']]) {
    writeFileSync(output, '');
    const result = spawnSync(process.execPath, [cli], {
      env: { ...env, INPUT_BASELINE_SHA256: pin }, encoding: 'utf8',
    });
    assert.equal(result.status, status, result.stdout + result.stderr);
    assert.equal(readFileSync(output, 'utf8').split('\n')[0], 'verdict=' + verdict);
    assert.doesNotMatch(result.stdout, /Expected SHA-256 undefined/);
  }
});

runtimeTest('shared expectation failures and repairs are distinct from compatibility', t => {
  const bad = archive(t, 'exports.double = x => x * 3');
  const good = archive(t, 'exports.double = x => x * 2');
  const suite = [{ ...call, equals: 6 }];
  assert.equal(diff('FAILED', bad, bad, suite).cases[0].outcome, 'VIOLATION');
  assert.equal(diff('REVIEW', bad, good, suite).cases[0].outcome, 'FIXED');
});

test('decimal mode keeps the documented answer and varies only one fractional operand', t => {
  const files = new Map([['README.md', Buffer.from(
    "~~~js\nconst { sum } = require('math');\nsum(0.1, 0.2) // = 0.3, not 0.30000000000000004\n~~~")]]);
  const pkg = { manifest: { name: 'math' }, files };
  const ordinary = generate(pkg, '0'.repeat(64));
  assert.ok(ordinary.checks.every(c => !('equals' in c)));
  const rows = generate(pkg, '0'.repeat(64), true).checks.filter(c => c.args);
  assert.deepEqual(rows.map(c => c.args), [
    [0.1, 0.2], ['0.1', 0.2], ['1e-1', 0.2], ['1E-1', 0.2],
    [0.1, '0.2'], [0.1, '2e-1'], [0.1, '2E-1'],
  ]);
  assert.ok(rows.every(c => c.equals === 0.3));
  const old = archive(t, 'exports.double = x => 2 * x');
  assert.equal(run(2, 'generate', old.file, '--decimal-strings').verdict, 'ERROR');
  assert.equal(run(2, 'generate', old.file, '--decimal-strings', '--runtime-contract').verdict, 'ERROR');
});

runtimeTest('baseline repeats a frozen suite and reports coverage without running the candidate', t => {
  const old = archive(t, 'exports.double = x => 2 * x');
  const suite = old.file + '.suite';
  run(0, 'generate', old.file, '--out', suite);
  const result = run(0, 'baseline', old.file, '--suite', suite, '--sha256', old.sha);
  assert.equal(result.schema, 'proofship.baseline.v1');
  assert.equal(result.verdict, 'READY');
  assert.equal(result.baselineCheck.status, 'READY');
  assert.equal(result.baselineCheck.runs, 2);
  assert.equal(result.baselineCheck.coverage.expected, 1);
  assert.ok(result.baselineCheck.coverage.calls > 0);
  assert.equal(run(1, 'baseline', old.file, '--suite', suite, '--sha256', '0'.repeat(64)).verdict, 'MISMATCH');
});

runtimeTest('baseline reports shared contradictions, missing coverage and unstable observations', t => {
  const bad = archive(t, 'exports.double = x => 3 * x');
  const varying = archive(t, 'exports.double = () => process.cwd()');
  const shared = diff('FAILED', bad, bad, [{ ...call, equals: 6 }]);
  assert.equal(shared.baselineCheck.status, 'CONFLICT');
  assert.equal(shared.cases[0].outcome, 'VIOLATION');
  const empty = diff('UNVERIFIED', bad, bad, [{ mode: 'require', source: 'manifest:root' }]);
  assert.equal(empty.baselineCheck.status, 'LOAD_ONLY');
  const unstable = diff('UNVERIFIED', varying, bad, [call]);
  assert.equal(unstable.baselineCheck.status, 'UNSTABLE');
  assert.equal(unstable.cases[0].outcome, 'UNVERIFIED');
  assert.notEqual(unstable.cases[0].repeat.value, unstable.cases[0].before.value);
});

test('type aliases and simple arrays yield public calls, zero-argument functions remain callable', () => {
  const files = new Map([['index.d.ts', Buffer.from(
    'declare function helper(values: number[]): number;\nexport { helper as total };\nexport declare function isReady(): boolean;')]]);
  const { checks } = generate({ manifest: { name: 'math', type: 'module' }, files }, '0'.repeat(64));
  assert.ok(!checks.some(c => c.export === 'helper'));
  assert.deepEqual(checks.find(c => c.export === 'total').args, [[1, 2]]);
  assert.equal(checks.find(c => c.export === 'isReady').callable, true);
});

test('platform-conditioned examples do not silently impose that platform on the next block', () => {
  const files = new Map([['README.md', Buffer.from(
    "~~~js\nconst foo = require('foo')\n// On a platform with `tr-TR`.\nfoo('abc') // 'conditional'\nfoo('xyz') // 'explicit'\n~~~")]]);
  const { checks } = generate({ manifest: { name: 'foo' }, files }, '0'.repeat(64));
  const conditional = checks.find(c => c.args?.[0] === 'abc');
  assert.ok(conditional && conditional.source.startsWith('conditional:') && !('equals' in conditional));
  assert.equal(checks.find(c => c.args?.[0] === 'xyz').equals, 'explicit');
});

test('unit inputs vary the magnitude and keep the documented unit and options', () => {
  const files = new Map([['README.md', Buffer.from([
    '~~~js', "const api = require('measure');", "api.parse('3.5 hrs', true) // 12600000",
    "api.bytes('1KB')", "api.label('1KB') // '1kb'", '~~~',
  ].join('\n'))]]);
  const { checks } = generate({ manifest: { name: 'measure' }, files }, '0'.repeat(64));
  assert.ok(checks.some(c => c.export === 'parse' && c.args[0] === '0.5 hrs' && c.args[1] === true && !('equals' in c)));
  assert.ok(checks.some(c => c.export === 'bytes' && c.args[0] === '1024KB'));
  assert.ok(!checks.some(c => c.export === 'parse' && c.args[0] === 'Hello World'));
  assert.ok(checks.some(c => c.export === 'label' && c.args[0] === 'Hello World'));
});

test('version boundaries follow the documented API, leaving other receivers alone', () => {
  const files = new Map([['README.md', Buffer.from([
    '~~~js', "const v = require('numbers');",
    "v.satisfies('6.37.18', '6.x') // true", "v.inc('6.37.18','prerelease','preview') // '6.37.19-preview.0'",
    "const { valid, minVersion } = require('numbers');", "valid('hello') // true", "minVersion('name') // '6.0.0'",
    "v.minVersion('name') // 'literal'", '~~~',
  ].join('\n'))]]);
  const { checks } = generate({ manifest: { name: 'numbers' }, files }, '0'.repeat(64));
  assert.ok(checks.some(c => c.args?.[1] === '~6.37' && c.args[0] === '6.37.0-rc.1' &&
    c.args[2]?.includePrerelease && !Object.hasOwn(c, 'equals')));
  assert.ok(checks.some(c => c.args?.[0] === '6.38.0-rc.1' && c.equals === false));
  assert.ok(checks.some(c => c.args?.[0] === '6.37.18-preview.next.9' && c.equals === '6.37.18-preview.next.10'));
  assert.ok(!checks.some(c => c.project || (c.export === 'valid' && c.source.startsWith('version:'))));
  assert.ok(checks.some(c => c.export === 'valid' && c.source.startsWith('boundary:')));
});

runtimeTest('a function presence check detects replacement without executing the function', t => {
  const good = archive(t, 'exports.double = () => {throw Error()}');
  const bad = archive(t, 'exports.double = true');
  const checks = [{ mode: 'require', export: 'double', callable: true, source: 'declared' }];
  assert.equal(diff('FAILED', good, bad, checks).cases[0].after.code, 'NOT_CALLABLE');
  diff('ERROR', good, bad, [{ ...checks[0], args: [] }]);
});
