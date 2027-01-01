import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { createSync } from 'tar';

const cli = fileURLToPath(new URL('../dist/proofship.cjs', import.meta.url));
const node24 = Number(process.versions.node.split('.')[0]) >= 24 ? test : test.skip;
node24('reproduce pins a failing value, shrinks only a preserved relation and emits a runnable Node script', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'proofship-repro-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true, maxRetries: 3 }));
  const pkg = join(cwd, 'package');
  mkdirSync(pkg);
  writeFileSync(join(pkg, 'package.json'), JSON.stringify({ name: 'demo', version: '1.0.0', main: 'index.js' }));
  writeFileSync(join(pkg, 'index.js'), "module.exports = (s,opts) => opts ? '' : s");
  cpSync(pkg, join(cwd, 'node_modules/demo'), { recursive: true });
  const file = join(cwd, 'new.tgz');
  createSync({ cwd, file, gzip: true }, ['package']);
  const pin = createHash('sha256').update(readFileSync(file)).digest('hex');
  const input = 'go();//hello';
  const checks = [
    { mode: 'require', args: ['abc'], equals: 'abc', source: 'example' },
    { mode: 'require', args: [input, { keep: false }], equals: input, source: 'rule:comment-preserve:README:L33' },
    { mode: 'require', args: [input, { keep: false }], equals: 'x', source: 'literal' },
  ];
  writeFileSync(join(cwd, 'suite.json'), JSON.stringify({
    schema: 'proofship.suite.v1', package: 'demo', baselineSha256: 'b'.repeat(64), checks,
  }));
  const run = (...args) => spawnSync(process.execPath, args, { cwd, encoding: 'utf8' });
  const reproduce = (hash, file, ...args) => run(cli, 'reproduce', 'new.tgz', '--suite', 'suite.json',
    '--sha256', hash, '--out', file, ...args);
  for (const r of [reproduce('a'.repeat(64), 'case.mjs'), reproduce(pin, 'case.mjs', '--case', '1')]) {
    assert.notEqual(r.status, 0);
    assert.equal(existsSync(join(cwd, 'case.mjs')), false);
  }
  const result = reproduce(pin, 'case.mjs');
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const row = JSON.parse(result.stdout);
  assert.equal(row.caseIndex, 2);
  assert.equal(row.original.check.args[0], input);
  assert.match(row.reduced.check.args[0], /^\/\/\w$/);
  assert.equal(row.reduced.check.equals, row.reduced.check.args[0]);
  assert.equal(row.verifiedRuns, 2);
  assert.notEqual(reproduce(pin, 'case.mjs', '--case', '3').status, 0);
  const replay = run('case.mjs');
  assert.equal(replay.status, 1);
  assert.equal(JSON.parse(replay.stdout).actual, '');
  assert.deepEqual(JSON.parse(reproduce(pin, 'literal.mjs', '--case', '3').stdout).reduced.check, checks[2]);
  writeFileSync(join(cwd, 'node_modules/demo/index.js'), 'module.exports = s => s');
  assert.equal(run('case.mjs').status, 0);
});
