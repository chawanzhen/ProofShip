import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { strToU8, zipSync } from 'fflate';

const cli = fileURLToPath(new URL('../bin/proofship.mjs', import.meta.url));
const zip = zipSync({ 'lib/入口.js': strToU8('hello'), 'index.html': strToU8('home') });
const digest = createHash('sha256').update(zip).digest('hex');

async function fixture(t, bytes = zip) {
  const dir = await mkdtemp(join(tmpdir(), 'proofship-inspect-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const file = join(dir, 'public package.zip');
  await writeFile(file, bytes);
  return (...args) => {
    const result = spawnSync(process.execPath, [cli, 'inspect', file, ...args], { encoding: 'utf8' });
    assert.ifError(result.error);
    assert.equal(result.stderr, '');
    return result;
  };
}

test('inspect checks every required path and identifies the archive bytes', async t => {
  const run = await fixture(t);
  const { status, stdout } = run('--require', 'index.html', '--require', 'lib/入口.js', '--json');
  assert.equal(status, 0);
  const report = JSON.parse(stdout);
  assert.equal(report.schema, 'proofship.inspection.v1');
  assert.equal(report.verdict, 'PRESENT');
  assert.equal(report.sha256, digest);
  assert.deepEqual(report.targets.map(item => item.path).sort(), ['index.html', 'lib/入口.js']);
  assert.ok(report.targets.every(item => item.present));
});

test('inspect reports the exact missing path and its source in both modes', async t => {
  const run = await fixture(t);
  const args = ['--require', 'Lib/入口.js', '--require', 'index.html'];
  const json = run(...args, '--json');
  assert.equal(json.status, 1);
  const report = JSON.parse(json.stdout);
  assert.equal(report.verdict, 'MISSING');
  assert.deepEqual(report.targets.filter(item => !item.present), [
    { path: 'Lib/入口.js', fields: ['required'], present: false },
  ]);
  const human = run(...args);
  assert.equal(human.status, 1);
  assert.match(human.stdout, /MISSING/);
  assert.match(human.stdout, /"Lib\/入口\.js".*required/);
  assert.ok(human.stdout.includes(digest));
  assert.match(human.stdout, /presence only/i);
});

test('inspect leaves ZIPs without required paths unverified', async t => {
  const run = await fixture(t);
  const { status, stdout } = run('--json');
  assert.equal(status, 3);
  const report = JSON.parse(stdout);
  assert.equal(report.verdict, 'UNVERIFIED');
  assert.deepEqual(report.targets, []);
});

test('inspect distinguishes an unreadable archive from a missing path', async t => {
  const run = await fixture(t, 'broken');
  const { status, stdout } = run('--require', 'index.html', '--json');
  assert.equal(status, 2);
  const report = JSON.parse(stdout);
  assert.equal(report.verdict, 'ERROR');
  assert.ok(report.message);
});
