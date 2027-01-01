import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { createSync } from 'tar';
import { compare } from '../src/comparison.mjs';
import { generate } from '../src/generate.mjs';
import { reproduce } from '../src/reproduce.mjs';
import { runContract } from '../src/runtime.mjs';

const node24 = Number(process.versions.node.split('.')[0]) >= 24 ? test : test.skip;
const late = `exports.f = () => {
  const v = { ready: false };
  Promise.resolve().then(() => v.ready = true);
  return v;
};`;

function fixture(t, code = late) {
  const cwd = mkdtempSync(join(tmpdir(), 'proofship-sync-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true, maxRetries: 3 }));
  const manifest = { name: 'api', version: '1.0.0', main: 'index.js' };
  const files = new Map([
    ['package.json', JSON.stringify(manifest)], ['index.js', code],
    ['README.md', Buffer.from("~~~js\nconst { f } = require('api')\nf() // {ready:true}\n~~~")],
  ]);
  const pkg = join(cwd, 'package');
  mkdirSync(pkg);
  for (const [path, text] of files) writeFileSync(join(pkg, path), text);
  const file = join(cwd, 'api.tgz');
  createSync({ cwd, file, gzip: true }, ['package']);
  const sha = createHash('sha256').update(readFileSync(file)).digest('hex');
  const suite = join(cwd, 'suite.json');
  writeFileSync(suite, JSON.stringify(generate({ manifest, files }, sha)));
  return { cwd, pkg, file, sha, suite, manifest, files };
}

node24('runtime reports the immediate value even when a microtask later makes it match', async t => {
  const api = fixture(t);
  const contract = join(api.cwd, 'contract.json');
  const run = (equals, returns) => {
    const check = { mode: 'require', export: 'f', args: [], returns, equals };
    writeFileSync(contract, JSON.stringify({ package: 'api', checks: [check] }));
    return runContract(contract, api);
  };
  const [failure] = (await run({ ready: true }, 'sync')).runtime.checks;
  assert.equal(failure.code, 'WRONG_RESULT');
  assert.deepEqual(failure.actual, { ready: false });
  assert.equal((await run({ ready: false }, 'sync')).verdict, 'PASSED');
  assert.equal((await run({ ready: true })).verdict, 'PASSED');
});

node24('diff detects a delayed update that violates a synchronous README example', async t => {
  const old = fixture(t, 'exports.f = () => ({ ready: true })');
  const next = fixture(t);
  const report = await compare({ baseline: old.file, baselineSha256: old.sha, archive: next.file,
    expected: next.sha, suite: old.suite });
  const row = report.cases.find(c => c.check.export === 'f');
  assert.equal(row.outcome, 'VIOLATION');
  assert.deepEqual(row.after.value, { ready: false });
});

node24('the generated reproduction observes the same immediate mismatch as the probe', async t => {
  const { cwd, pkg, file, sha, suite } = fixture(t);
  cpSync(pkg, join(cwd, 'node_modules/api'), { recursive: true });
  const out = join(cwd, 'case.mjs');
  const result = await reproduce(file, { suite, sha256: sha, out });
  assert.deepEqual(result.reduced.actual, { ready: false });
  const run = () => spawnSync(process.execPath, [out], { cwd, encoding: 'utf8' });
  const replay = run();
  assert.equal(replay.status, 1, replay.stderr);
  assert.deepEqual(JSON.parse(replay.stdout), { expected: { ready: true }, actual: { ready: false } });
  for (const source of [
    'exports.f = async () => ({ ready: true })',
    'exports.f = () => ({ get then() { delete this.then; return resolve => resolve({ ready: true }) } })',
  ]) {
    writeFileSync(join(cwd, 'node_modules/api/index.js'), source);
    const resolved = run();
    assert.equal(resolved.status, 0, resolved.stderr);
    assert.deepEqual(JSON.parse(resolved.stdout).actual, { ready: true });
  }
});
