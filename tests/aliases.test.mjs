import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { createSync } from 'tar';
import { generate } from '../src/generate.mjs';
import { readmeChecks } from '../src/readme.mjs';
import { validateChecks } from '../src/runtime.mjs';

const manifest = { name: 'sample', version: '1.0.0', main: 'index.js' };
const doc = (...lines) => ['~~~js', "const f = require('sample')", 'const a = {};', ...lines, '~~~'].join('\n');

test('shared and independent arguments have distinct README answers', () => {
  const files = new Map([['README.md', Buffer.from(doc('const b = {};', 'f(a, a) // true', 'f(a, b) // false'))]]);
  const { checks } = generate({ manifest, files }, 'a'.repeat(64));
  const calls = checks.filter(c => c.args);
  assert.deepEqual(calls.map(c => c.equals), [true, false]);
  assert.deepEqual(calls[0].aliases, [[1, 0]]);
  assert.equal(calls[1].aliases, undefined);
});

test('aliases point directly to the first argument and nested sharing is omitted', () => {
  const rows = readmeChecks('sample', doc(
    'const b = [{x: 1}]', 'f(b, a, a, b, a)', 'f(a, [a])', 'f({x: a}, a)', 'f([a, a])', 'f({x: [a]})',
  ));
  assert.equal(rows.length, 2);
  assert.deepEqual(rows[0].aliases, [[2, 1], [3, 0], [4, 1]]);
  assert.deepEqual(rows[1].args, [{ x: [{}] }]);
  assert.equal(rows[1].aliases, undefined);
});

test('derived calls retain aliases only when they keep the shared arguments', () => {
  for (const intro of ['', 'Only supports 2 digits.']) {
    const files = new Map([['README.md', Buffer.from(intro + '\n' + doc('f(1, a, a)'))]]);
    const calls = generate({ manifest, files }, 'a'.repeat(64)).checks.filter(c => c.args);
    assert.ok(calls.length > 1);
    for (const call of calls) assert.deepEqual(call.aliases, [[2, 1]]);
  }
  const files = new Map([['README.md', Buffer.from(doc("f.satisfies('1.2.3', '^1', a, a) // true"))]]);
  const variants = generate({ manifest, files }, 'a'.repeat(64)).checks.filter(c => c.source.startsWith('version:'));
  assert.ok(variants.length > 0);
  assert.ok(variants.every(c => !c.aliases));
});

test('alias metadata requires earlier matching objects and unique ordered destinations without chains', () => {
  const check = { mode: 'require', args: [{}, {}, {}, [], [], null, null, 1, 1, { x: true }], equals: true };
  validateChecks([{ ...check, aliases: [[1, 0], [2, 0], [4, 3]] }]);
  for (const aliases of [null, [], [1, 0], [[1]], [[1, 0, 0]], [['1', 0]], [[1, -1]], [[1, 0.5]],
    [[0, 1]], [[1, 1]], [[10, 0]], [[1, 0], [1, 0]], [[2, 0], [1, 0]], [[1, 0], [2, 1]],
    [[3, 0]], [[6, 5]], [[8, 7]], [[9, 0]]])
    assert.throws(() => validateChecks([{ ...check, aliases }]), /Invalid check/);
  assert.throws(() => validateChecks([{ mode: 'require', aliases: [[1, 0]] }]), /Invalid check/);
});

const node24 = Number(process.versions.node.split('.')[0]) >= 24 ? test : test.skip;
node24('runtime, baseline, diff and the standalone reproduction preserve object identity', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'proofship-aliases-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true, maxRetries: 3 }));
  const pkg = join(cwd, 'package');
  mkdirSync(pkg);
  writeFileSync(join(pkg, 'package.json'), JSON.stringify(manifest));
  writeFileSync(join(pkg, 'README.md'), doc('f(a, a) // true', 'const b = []', 'f(b, b) // true', 'f({}, {}) // false'));
  const valid = 'module.exports = (a, b) => a === b';
  function pack(file, body) {
    writeFileSync(join(pkg, 'index.js'), body);
    createSync({ cwd, file: join(cwd, file), gzip: true }, ['package']);
    return createHash('sha256').update(readFileSync(join(cwd, file))).digest('hex');
  }
  const old = pack('old.tgz', valid);
  const next = pack('next.tgz', 'module.exports = (a, b) => a !== b');
  const cli = fileURLToPath(new URL('../bin/proofship.mjs', import.meta.url));
  function run(status, ...args) {
    const result = spawnSync(process.execPath, args, { cwd, encoding: 'utf8' });
    assert.equal(result.status, status, result.stdout + result.stderr);
    return JSON.parse(result.stdout);
  }
  run(0, cli, 'generate', 'old.tgz', '--out', 'suite.json');
  run(0, cli, 'generate', 'old.tgz', '--runtime-contract', '--out', 'contract.json');
  const runtime = (status, file, pin) => run(status, cli, 'runtime', file, '--contract', 'contract.json', '--sha256', pin);
  assert.equal(runtime(0, 'old.tgz', old).verdict, 'PASSED');
  assert.equal(runtime(1, 'next.tgz', next).runtime.checks[0].code, 'WRONG_RESULT');
  assert.equal(run(0, cli, 'baseline', 'old.tgz', '--suite', 'suite.json', '--sha256', old).verdict, 'READY');
  const diff = run(1, cli, 'diff', 'old.tgz', 'next.tgz', '--suite', 'suite.json', '--baseline-sha256', old, '--sha256', next);
  assert.equal(diff.counts.VIOLATION, 3);
  const repro = run(0, cli, 'reproduce', 'next.tgz', '--suite', 'suite.json', '--sha256', next, '--case', '2', '--out', 'case.mjs');
  assert.equal(repro.original.actual, false);
  cpSync(pkg, join(cwd, 'node_modules/sample'), { recursive: true });
  assert.deepEqual(run(1, 'case.mjs'), { expected: true, actual: false });
  writeFileSync(join(cwd, 'node_modules/sample/index.js'), valid);
  assert.deepEqual(run(0, 'case.mjs'), { expected: true, actual: true });

  const check = { mode: 'require', args: ['  ', {}, {}], aliases: [[2, 1]], equals: '', source: 'rule:blank-lines:README:L8' };
  writeFileSync(join(cwd, 'custom.json'), JSON.stringify({
    schema: 'proofship.suite.v1', package: manifest.name, baselineSha256: old, checks: [check],
  }));
  const custom = run(0, cli, 'reproduce', 'next.tgz', '--suite', 'custom.json', '--sha256', next, '--out', 'custom.mjs');
  assert.deepEqual(custom.reduced.check, check);
});
